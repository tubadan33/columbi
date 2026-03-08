import type {
  Tab,
  HttpMethod,
  HeaderEntry,
  AuthConfig,
  FormDataField,
  RequestBodyType,
} from "../types";

export interface ParsedRequest {
  method: HttpMethod;
  url: string;
  useHttps: boolean;
  headers: HeaderEntry[];
  auth: AuthConfig;
  bodyType: RequestBodyType;
  body: string;
  formFields: FormDataField[];
}

// ---------------------------------------------------------------------------
// Shell helpers
// ---------------------------------------------------------------------------

function shellEscape(s: string): string {
  if (s.length === 0) return "''";
  // If the string contains only safe characters, return as-is
  if (/^[A-Za-z0-9_./:@%+=,-]+$/.test(s)) return s;
  // Wrap in single quotes, escaping any embedded single quotes
  return "'" + s.replace(/'/g, "'\\''") + "'";
}

// ---------------------------------------------------------------------------
// tabToCurl
// ---------------------------------------------------------------------------

export function tabToCurl(tab: Tab): string {
  const parts: string[] = ["curl"];

  // Method – omit -X for GET
  if (tab.method !== "GET") {
    parts.push(`-X ${tab.method}`);
  }

  // URL with protocol prefix
  const protocol = tab.useHttps ? "https://" : "http://";
  const url = tab.url.startsWith("http://") || tab.url.startsWith("https://")
    ? tab.url
    : `${protocol}${tab.url}`;
  parts.push(shellEscape(url));

  // Auth
  if (tab.auth.type === "bearer" && tab.auth.bearer_token) {
    parts.push(`-H ${shellEscape(`Authorization: Bearer ${tab.auth.bearer_token}`)}`);
  } else if (tab.auth.type === "basic" && tab.auth.basic_username !== undefined) {
    parts.push(`-u ${shellEscape(`${tab.auth.basic_username}:${tab.auth.basic_password ?? ""}`)}`);
  } else if (tab.auth.type === "api_key" && tab.auth.api_key_key) {
    if (tab.auth.api_key_add_to === "query_param") {
      // Already baked into URL params by caller, but include as header fallback
      // No header to add for query_param
    } else {
      parts.push(`-H ${shellEscape(`${tab.auth.api_key_key}: ${tab.auth.api_key_value ?? ""}`)}`);
    }
  }

  // Headers
  const enabledHeaders = tab.headers.filter((h) => h.enabled && h.key.trim());
  for (const h of enabledHeaders) {
    parts.push(`-H ${shellEscape(`${h.key}: ${h.value}`)}`);
  }

  // Body
  if (tab.bodyType === "json" && tab.body.trim()) {
    parts.push(`-H ${shellEscape("Content-Type: application/json")}`);
    parts.push(`-d ${shellEscape(tab.body)}`);
  } else if (tab.bodyType === "raw" && tab.body.trim()) {
    parts.push(`-d ${shellEscape(tab.body)}`);
  } else if (tab.bodyType === "graphql" && tab.body.trim()) {
    // GraphQL body is stored as JSON string with { query, variables }
    parts.push(`-H ${shellEscape("Content-Type: application/json")}`);
    parts.push(`-d ${shellEscape(tab.body)}`);
  } else if (tab.bodyType === "form_data") {
    const enabledFields = tab.formFields.filter((f) => f.enabled && f.key.trim());
    for (const field of enabledFields) {
      if (field.type === "file") {
        parts.push(`-F ${shellEscape(`${field.key}=@${field.value}`)}`);
      } else {
        parts.push(`-F ${shellEscape(`${field.key}=${field.value}`)}`);
      }
    }
  } else if (tab.bodyType === "url_encoded") {
    const enabledFields = tab.formFields.filter((f) => f.enabled && f.key.trim());
    for (const field of enabledFields) {
      parts.push(`--data-urlencode ${shellEscape(`${field.key}=${field.value}`)}`);
    }
  }

  // Join with line continuations
  if (parts.length <= 2) {
    return parts.join(" ");
  }
  return parts.join(" \\\n  ");
}

// ---------------------------------------------------------------------------
// parseCurl
// ---------------------------------------------------------------------------

const VALID_METHODS: HttpMethod[] = [
  "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD",
];

function isHttpMethod(s: string): s is HttpMethod {
  return VALID_METHODS.includes(s.toUpperCase() as HttpMethod);
}

/**
 * Tokenize a command string respecting single and double quotes.
 * Handles escaped characters within double quotes.
 */
function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (ch === "'" ) {
      // Single-quoted string – no escape processing
      i++;
      while (i < input.length && input[i] !== "'") {
        current += input[i];
        i++;
      }
      i++; // skip closing quote
    } else if (ch === '"') {
      // Double-quoted string – handle backslash escapes
      i++;
      while (i < input.length && input[i] !== '"') {
        if (input[i] === "\\" && i + 1 < input.length) {
          const next = input[i + 1];
          if (next === '"' || next === "\\" || next === "'" || next === "n") {
            current += next === "n" ? "\n" : next;
            i += 2;
            continue;
          }
        }
        current += input[i];
        i++;
      }
      i++; // skip closing quote
    } else if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = "";
      }
      i++;
    } else if (ch === "\\" && i + 1 < input.length && /\s/.test(input[i + 1])) {
      // Escaped whitespace outside quotes
      current += input[i + 1];
      i += 2;
    } else {
      current += ch;
      i++;
    }
  }

  if (current.length > 0) {
    tokens.push(current);
  }

  return tokens;
}

export function parseCurl(input: string): ParsedRequest | null {
  // Normalize line continuations and collapse whitespace
  const normalized = input
    .replace(/\\\r?\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized.toLowerCase().startsWith("curl ")) {
    return null;
  }

  const tokens = tokenize(normalized.slice(5)); // skip "curl "

  let method: HttpMethod = "GET";
  let methodExplicit = false;
  let url = "";
  let useHttps = true;
  const headers: HeaderEntry[] = [];
  let auth: AuthConfig = { type: "none" };
  let bodyType: RequestBodyType = "none";
  let body = "";
  const formFields: FormDataField[] = [];
  let hasBody = false;
  let hasFormData = false;
  let hasUrlEncoded = false;

  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i];

    if (token === "-X" || token === "--request") {
      i++;
      if (i < tokens.length && isHttpMethod(tokens[i])) {
        method = tokens[i].toUpperCase() as HttpMethod;
        methodExplicit = true;
      }
    } else if (token === "-H" || token === "--header") {
      i++;
      if (i < tokens.length) {
        const headerStr = tokens[i];
        const colonIdx = headerStr.indexOf(":");
        if (colonIdx > 0) {
          const key = headerStr.slice(0, colonIdx).trim();
          const value = headerStr.slice(colonIdx + 1).trim();

          // Detect auth from Authorization header
          if (key.toLowerCase() === "authorization") {
            if (value.toLowerCase().startsWith("bearer ")) {
              auth = {
                type: "bearer",
                bearer_token: value.slice(7).trim(),
              };
            } else if (value.toLowerCase().startsWith("basic ")) {
              const decoded = safeBase64Decode(value.slice(6).trim());
              if (decoded) {
                const sepIdx = decoded.indexOf(":");
                auth = {
                  type: "basic",
                  basic_username: sepIdx >= 0 ? decoded.slice(0, sepIdx) : decoded,
                  basic_password: sepIdx >= 0 ? decoded.slice(sepIdx + 1) : "",
                };
              }
            }
            // Don't add Authorization header to headers list
          } else if (key.toLowerCase() === "content-type") {
            // Skip Content-Type – it's inferred from body type
          } else {
            headers.push({ key, value, enabled: true });
          }
        }
      }
    } else if (token === "-u" || token === "--user") {
      i++;
      if (i < tokens.length) {
        const userStr = tokens[i];
        const sepIdx = userStr.indexOf(":");
        auth = {
          type: "basic",
          basic_username: sepIdx >= 0 ? userStr.slice(0, sepIdx) : userStr,
          basic_password: sepIdx >= 0 ? userStr.slice(sepIdx + 1) : "",
        };
      }
    } else if (token === "-d" || token === "--data" || token === "--data-raw") {
      i++;
      if (i < tokens.length) {
        body = tokens[i];
        hasBody = true;
      }
    } else if (token === "--data-urlencode") {
      i++;
      if (i < tokens.length) {
        hasUrlEncoded = true;
        const fieldStr = tokens[i];
        const eqIdx = fieldStr.indexOf("=");
        if (eqIdx >= 0) {
          formFields.push({
            key: fieldStr.slice(0, eqIdx),
            value: fieldStr.slice(eqIdx + 1),
            enabled: true,
            type: "text",
          });
        }
      }
    } else if (token === "-F" || token === "--form") {
      i++;
      if (i < tokens.length) {
        hasFormData = true;
        const fieldStr = tokens[i];
        const eqIdx = fieldStr.indexOf("=");
        if (eqIdx >= 0) {
          const key = fieldStr.slice(0, eqIdx);
          const val = fieldStr.slice(eqIdx + 1);
          if (val.startsWith("@")) {
            formFields.push({
              key,
              value: val.slice(1),
              enabled: true,
              type: "file",
            });
          } else {
            formFields.push({
              key,
              value: val,
              enabled: true,
              type: "text",
            });
          }
        }
      }
    } else if (!token.startsWith("-")) {
      // Positional argument – treat as URL
      if (!url) {
        url = token;
      }
    }
    // Skip other flags we don't handle (e.g. -v, -k, --compressed)

    i++;
  }

  if (!url) return null;

  // Determine useHttps from URL
  if (url.startsWith("http://")) {
    useHttps = false;
  } else if (url.startsWith("https://")) {
    useHttps = true;
  }

  // Determine body type
  if (hasFormData) {
    bodyType = "form_data";
  } else if (hasUrlEncoded) {
    bodyType = "url_encoded";
  } else if (hasBody) {
    // Try to detect JSON
    if (isJsonString(body)) {
      bodyType = "json";
    } else {
      bodyType = "raw";
    }
  }

  // Default method to POST when body is present and method wasn't explicitly set
  if (hasBody || hasFormData || hasUrlEncoded) {
    if (!methodExplicit && method === "GET") {
      method = "POST";
    }
  }

  // Add empty rows at end of headers and formFields for editor UX
  headers.push({ key: "", value: "", enabled: true });
  if (formFields.length > 0) {
    formFields.push({ key: "", value: "", enabled: true, type: "text" });
  }

  return {
    method,
    url,
    useHttps,
    headers,
    auth,
    bodyType,
    body: hasFormData || hasUrlEncoded ? "" : body,
    formFields,
  };
}

// ---------------------------------------------------------------------------
// isCurl
// ---------------------------------------------------------------------------

export function isCurl(text: string): boolean {
  return text.trimStart().toLowerCase().startsWith("curl ");
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isJsonString(s: string): boolean {
  try {
    JSON.parse(s);
    return true;
  } catch {
    return false;
  }
}

function safeBase64Decode(s: string): string | null {
  try {
    return atob(s);
  } catch {
    return null;
  }
}
