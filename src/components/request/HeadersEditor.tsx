import { useState, useRef } from "react";
import type { HeaderEntry } from "../../types";

const COMMON_HEADERS = [
  "Accept",
  "Accept-Encoding",
  "Accept-Language",
  "Authorization",
  "Cache-Control",
  "Content-Type",
  "Cookie",
  "If-Modified-Since",
  "If-None-Match",
  "Origin",
  "Referer",
  "User-Agent",
  "X-Requested-With",
  "X-API-Key",
  "X-Correlation-ID",
  "X-Request-ID",
];

interface Props {
  headers: HeaderEntry[];
  onChange: (headers: HeaderEntry[]) => void;
}

export function HeadersEditor({ headers, onChange }: Props) {
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const updateHeader = (
    index: number,
    field: keyof HeaderEntry,
    value: string | boolean
  ) => {
    const updated = headers.map((h, i) =>
      i === index ? { ...h, [field]: value } : h
    );
    onChange(updated);

    if (field === "key" && typeof value === "string") {
      if (value.length > 0) {
        const filtered = COMMON_HEADERS.filter((h) =>
          h.toLowerCase().startsWith(value.toLowerCase())
        );
        setSuggestions(filtered.slice(0, 5));
      } else {
        setSuggestions([]);
      }
    }
  };

  const selectSuggestion = (index: number, suggestion: string) => {
    updateHeader(index, "key", suggestion);
    setSuggestions([]);
    setFocusedIndex(null);
  };

  const addHeader = () => {
    onChange([...headers, { key: "", value: "", enabled: true }]);
  };

  const removeHeader = (index: number) => {
    if (headers.length <= 1) return;
    onChange(headers.filter((_, i) => i !== index));
  };

  return (
    <div className="p-3">
      <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ color: "var(--text-muted)" }}>
            <th className="w-8 p-1"></th>
            <th className="text-left p-1 font-normal">Key</th>
            <th className="text-left p-1 font-normal">Value</th>
            <th className="w-8 p-1"></th>
          </tr>
        </thead>
        <tbody>
          {headers.map((header, index) => (
            <tr key={index}>
              <td className="p-1 text-center">
                <input
                  type="checkbox"
                  checked={header.enabled}
                  onChange={(e) =>
                    updateHeader(index, "enabled", e.target.checked)
                  }
                  className="cursor-pointer accent-[var(--accent)]"
                />
              </td>
              <td className="p-1 relative">
                <input
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  value={header.key}
                  onChange={(e) => updateHeader(index, "key", e.target.value)}
                  onFocus={() => setFocusedIndex(index)}
                  onBlur={() =>
                    setTimeout(() => {
                      setFocusedIndex(null);
                      setSuggestions([]);
                    }, 150)
                  }
                  placeholder="Header name"
                  className="w-full px-2 py-1.5 rounded text-sm outline-none border border-transparent focus:border-[var(--accent)]"
                  style={{
                    background: "var(--bg-surface)",
                    color: "var(--text-primary)",
                  }}
                />
                {focusedIndex === index && suggestions.length > 0 && (
                  <div
                    className="absolute z-10 top-full left-1 right-1 mt-0.5 rounded shadow-lg overflow-hidden"
                    style={{
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    {suggestions.map((s) => (
                      <div
                        key={s}
                        className="px-2 py-1.5 text-xs cursor-pointer"
                        style={{ color: "var(--text-primary)" }}
                        onMouseEnter={(e) =>
                          (e.currentTarget.style.background =
                            "var(--bg-hover)")
                        }
                        onMouseLeave={(e) =>
                          (e.currentTarget.style.background = "transparent")
                        }
                        onMouseDown={() => selectSuggestion(index, s)}
                      >
                        {s}
                      </div>
                    ))}
                  </div>
                )}
              </td>
              <td className="p-1">
                <input
                  type="text"
                  value={header.value}
                  onChange={(e) => updateHeader(index, "value", e.target.value)}
                  placeholder="Value"
                  className="w-full px-2 py-1.5 rounded text-sm outline-none border border-transparent focus:border-[var(--accent)]"
                  style={{
                    background: "var(--bg-surface)",
                    color: "var(--text-primary)",
                  }}
                />
              </td>
              <td className="p-1 text-center">
                <button
                  onClick={() => removeHeader(index)}
                  className="text-[var(--text-muted)] hover:text-[var(--error)] cursor-pointer"
                  style={{ background: "none", border: "none" }}
                >
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        onClick={addHeader}
        className="mt-2 px-3 py-1 text-xs rounded cursor-pointer border-none transition-colors"
        style={{
          background: "var(--bg-surface)",
          color: "var(--text-secondary)",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "var(--bg-surface)")}
      >
        + Add Header
      </button>
    </div>
  );
}
