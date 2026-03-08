import type { KeyValuePair } from "../../types";

interface Props {
  headers: KeyValuePair[];
}

interface ParsedCookie {
  name: string;
  value: string;
  domain?: string;
  path?: string;
  expires?: string;
  httpOnly: boolean;
  secure: boolean;
  sameSite?: string;
}

function parseCookies(headers: KeyValuePair[]): ParsedCookie[] {
  return headers
    .filter((h) => h.key.toLowerCase() === "set-cookie")
    .map((h) => {
      const parts = h.value.split(";").map((p) => p.trim());
      const [nameValue, ...attrs] = parts;
      const eqIndex = nameValue.indexOf("=");
      const name = eqIndex >= 0 ? nameValue.slice(0, eqIndex) : nameValue;
      const value = eqIndex >= 0 ? nameValue.slice(eqIndex + 1) : "";

      const cookie: ParsedCookie = {
        name,
        value,
        httpOnly: false,
        secure: false,
      };

      for (const attr of attrs) {
        const lower = attr.toLowerCase();
        if (lower === "httponly") cookie.httpOnly = true;
        else if (lower === "secure") cookie.secure = true;
        else if (lower.startsWith("domain="))
          cookie.domain = attr.slice(7);
        else if (lower.startsWith("path=")) cookie.path = attr.slice(5);
        else if (lower.startsWith("expires="))
          cookie.expires = attr.slice(8);
        else if (lower.startsWith("samesite="))
          cookie.sameSite = attr.slice(9);
      }
      return cookie;
    });
}

export function ResponseCookies({ headers }: Props) {
  const cookies = parseCookies(headers);

  if (cookies.length === 0) {
    return (
      <div
        className="flex items-center justify-center h-full text-sm"
        style={{ color: "var(--text-muted)" }}
      >
        No cookies in response
      </div>
    );
  }

  return (
    <div className="p-3">
      <table className="w-full text-xs" style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ color: "var(--text-muted)" }}>
            <th className="text-left p-1.5 font-normal">Name</th>
            <th className="text-left p-1.5 font-normal">Value</th>
            <th className="text-left p-1.5 font-normal">Domain</th>
            <th className="text-left p-1.5 font-normal">Path</th>
            <th className="text-left p-1.5 font-normal">Flags</th>
          </tr>
        </thead>
        <tbody>
          {cookies.map((cookie, index) => (
            <tr
              key={index}
              className="border-b"
              style={{ borderColor: "var(--border)" }}
            >
              <td
                className="p-1.5 font-mono"
                style={{ color: "var(--accent)" }}
              >
                {cookie.name}
              </td>
              <td
                className="p-1.5 font-mono break-all max-w-[200px] truncate"
                style={{ color: "var(--text-secondary)" }}
              >
                {cookie.value}
              </td>
              <td
                className="p-1.5"
                style={{ color: "var(--text-muted)" }}
              >
                {cookie.domain ?? "-"}
              </td>
              <td
                className="p-1.5"
                style={{ color: "var(--text-muted)" }}
              >
                {cookie.path ?? "-"}
              </td>
              <td className="p-1.5">
                <div className="flex gap-1">
                  {cookie.secure && (
                    <span
                      className="px-1 py-0.5 rounded text-[10px]"
                      style={{
                        background: "var(--success)" + "20",
                        color: "var(--success)",
                      }}
                    >
                      Secure
                    </span>
                  )}
                  {cookie.httpOnly && (
                    <span
                      className="px-1 py-0.5 rounded text-[10px]"
                      style={{
                        background: "var(--warning)" + "20",
                        color: "var(--warning)",
                      }}
                    >
                      HttpOnly
                    </span>
                  )}
                  {cookie.sameSite && (
                    <span
                      className="px-1 py-0.5 rounded text-[10px]"
                      style={{
                        background: "var(--accent)" + "20",
                        color: "var(--accent)",
                      }}
                    >
                      {cookie.sameSite}
                    </span>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
