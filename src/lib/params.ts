import type { QueryParam } from "../types";

/** Parse query params from a URL string. */
export function parseParamsFromUrl(url: string): QueryParam[] {
  try {
    const questionMark = url.indexOf("?");
    if (questionMark === -1) return [];

    const queryString = url.slice(questionMark + 1);
    if (!queryString) return [];

    return queryString.split("&").map((pair) => {
      const eqIndex = pair.indexOf("=");
      if (eqIndex === -1) {
        return { key: decodeSafe(pair), value: "", enabled: true };
      }
      return {
        key: decodeSafe(pair.slice(0, eqIndex)),
        value: decodeSafe(pair.slice(eqIndex + 1)),
        enabled: true,
      };
    });
  } catch {
    return [];
  }
}

/** Build a URL with query params appended. */
export function buildUrlWithParams(
  baseUrl: string,
  params: QueryParam[]
): string {
  const questionMark = baseUrl.indexOf("?");
  const base = questionMark === -1 ? baseUrl : baseUrl.slice(0, questionMark);

  const enabled = params.filter((p) => p.enabled && p.key.trim());
  if (enabled.length === 0) return base;

  const query = enabled
    .map((p) => `${encodeSafe(p.key)}=${encodeSafe(p.value)}`)
    .join("&");

  return `${base}?${query}`;
}

function decodeSafe(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function encodeSafe(s: string): string {
  try {
    return encodeURIComponent(s);
  } catch {
    return s;
  }
}
