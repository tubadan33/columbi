import type { KeyValuePair } from "../../types";

interface Props {
  headers: KeyValuePair[];
}

export function ResponseHeaders({ headers }: Props) {
  if (headers.length === 0) {
    return (
      <div
        className="flex items-center justify-center h-full text-sm"
        style={{ color: "var(--text-muted)" }}
      >
        No response headers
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
          </tr>
        </thead>
        <tbody>
          {headers.map((header, index) => (
            <tr
              key={index}
              className="border-b"
              style={{ borderColor: "var(--border)" }}
            >
              <td
                className="p-1.5 font-mono"
                style={{ color: "var(--accent)" }}
              >
                {header.key}
              </td>
              <td
                className="p-1.5 font-mono break-all"
                style={{ color: "var(--text-secondary)" }}
              >
                {header.value}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
