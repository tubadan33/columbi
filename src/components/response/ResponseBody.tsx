import { useMemo, useState } from "react";

interface Props {
  bodyText?: string;
  contentType?: string;
}

export function ResponseBody({ bodyText, contentType }: Props) {
  const [viewMode, setViewMode] = useState<"pretty" | "raw">("pretty");

  const formattedBody = useMemo(() => {
    if (!bodyText) return "";
    if (viewMode === "raw") return bodyText;

    const isJson =
      contentType?.includes("json") ||
      bodyText.trimStart().startsWith("{") ||
      bodyText.trimStart().startsWith("[");

    if (isJson) {
      try {
        return JSON.stringify(JSON.parse(bodyText), null, 2);
      } catch {
        return bodyText;
      }
    }
    return bodyText;
  }, [bodyText, contentType, viewMode]);

  if (!bodyText) {
    return (
      <div
        className="flex items-center justify-center h-full text-sm"
        style={{ color: "var(--text-muted)" }}
      >
        No response body
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex gap-1 px-3 py-2">
        <button
          onClick={() => setViewMode("pretty")}
          className="px-2 py-0.5 text-xs rounded cursor-pointer border-none"
          style={{
            background:
              viewMode === "pretty" ? "var(--accent)" : "var(--bg-surface)",
            color:
              viewMode === "pretty"
                ? "var(--bg-primary)"
                : "var(--text-secondary)",
          }}
        >
          Pretty
        </button>
        <button
          onClick={() => setViewMode("raw")}
          className="px-2 py-0.5 text-xs rounded cursor-pointer border-none"
          style={{
            background:
              viewMode === "raw" ? "var(--accent)" : "var(--bg-surface)",
            color:
              viewMode === "raw"
                ? "var(--bg-primary)"
                : "var(--text-secondary)",
          }}
        >
          Raw
        </button>
      </div>
      <pre
        className="flex-1 overflow-auto p-3 m-0 text-xs font-mono leading-relaxed whitespace-pre-wrap break-all"
        style={{ color: "var(--text-primary)" }}
      >
        {formattedBody}
      </pre>
    </div>
  );
}
