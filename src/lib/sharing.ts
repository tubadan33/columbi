import type {
  Tab,
  Collection,
  HttpMethod,
  QueryParam,
  HeaderEntry,
  RequestBodyType,
  FormDataField,
  AuthConfig,
} from "../types";

export interface ColumbiRequestEnvelope {
  columbi_version: "1";
  type: "request";
  data: {
    method: HttpMethod;
    url: string;
    useHttps: boolean;
    params: QueryParam[];
    headers: HeaderEntry[];
    bodyType: RequestBodyType;
    body: string;
    formFields: FormDataField[];
    auth: AuthConfig;
  };
}

export interface ColumbiCollectionEnvelope {
  columbi_version: "1";
  type: "collection";
  data: Collection;
}

export type ColumbiEnvelope = ColumbiRequestEnvelope | ColumbiCollectionEnvelope;

/**
 * Serialize a Tab into a Columbi JSON envelope string.
 * Filters out empty rows (key.trim() === "") from params, headers, formFields.
 */
export function tabToJson(tab: Tab): string {
  const notEmpty = <T extends { key: string }>(row: T) => row.key.trim() !== "";

  const envelope: ColumbiRequestEnvelope = {
    columbi_version: "1",
    type: "request",
    data: {
      method: tab.method,
      url: tab.url,
      useHttps: tab.useHttps,
      params: tab.params.filter(notEmpty),
      headers: tab.headers.filter(notEmpty),
      bodyType: tab.bodyType,
      body: tab.body,
      formFields: tab.formFields.filter(notEmpty),
      auth: tab.auth,
    },
  };

  return JSON.stringify(envelope, null, 2);
}

/**
 * Serialize a Collection into a Columbi JSON envelope string.
 */
export function collectionToJson(collection: Collection): string {
  const envelope: ColumbiCollectionEnvelope = {
    columbi_version: "1",
    type: "collection",
    data: collection,
  };

  return JSON.stringify(envelope, null, 2);
}

/**
 * Parse text as a Columbi JSON envelope. Returns null if invalid.
 */
export function parseColumbiJson(text: string): ColumbiEnvelope | null {
  try {
    const parsed = JSON.parse(text);
    if (
      parsed &&
      typeof parsed === "object" &&
      parsed.columbi_version === "1" &&
      (parsed.type === "request" || parsed.type === "collection") &&
      parsed.data !== undefined
    ) {
      return parsed as ColumbiEnvelope;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Quick check whether text looks like a Columbi JSON envelope.
 */
export function isColumbiJson(text: string): boolean {
  return text.trimStart().startsWith("{") && text.includes("columbi_version");
}
