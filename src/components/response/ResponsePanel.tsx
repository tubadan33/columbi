import { useState } from "react";
import { ResponseMeta } from "./ResponseMeta";
import { ResponseBody } from "./ResponseBody";
import { ResponseHeaders } from "./ResponseHeaders";
import { ResponseCookies } from "./ResponseCookies";
import type { ExecutionResult } from "../../types";

type ResponseTab = "body" | "headers" | "cookies";

interface Props {
  result: ExecutionResult | null;
  loading: boolean;
  error: string | null;
}

export function ResponsePanel({ result, loading, error }: Props) {
  const [activeTab, setActiveTab] = useState<ResponseTab>("body");

  if (loading) {
    return (
      <div
        className="flex items-center justify-center h-full text-sm"
        style={{ color: "var(--text-muted)" }}
      >
        <div className="flex items-center gap-2">
          <span className="inline-block w-4 h-4 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
          Sending request...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full p-4">
        <div
          className="text-sm p-4 rounded max-w-md"
          style={{
            background: "var(--error)" + "15",
            color: "var(--error)",
          }}
        >
          <div className="font-semibold mb-1">Request Failed</div>
          <div className="text-xs opacity-80">{error}</div>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div
        className="flex flex-col items-center justify-center h-full text-sm gap-2"
        style={{ color: "var(--text-muted)" }}
      >
        <div className="text-2xl opacity-30">↑</div>
        <div>Enter a URL and click Send to get a response</div>
        <div className="text-xs opacity-60">Ctrl+Enter to send</div>
      </div>
    );
  }

  const { response } = result;
  const cookieCount = response.headers.filter(
    (h) => h.key.toLowerCase() === "set-cookie"
  ).length;

  const tabs: { key: ResponseTab; label: string }[] = [
    { key: "body", label: "Body" },
    { key: "headers", label: `Headers (${response.headers.length})` },
    {
      key: "cookies",
      label: cookieCount > 0 ? `Cookies (${cookieCount})` : "Cookies",
    },
  ];

  return (
    <div className="flex flex-col h-full">
      <div
        className="flex items-center border-b"
        style={{ borderColor: "var(--border)" }}
      >
        <ResponseMeta response={response} />
        <div className="flex ml-auto">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className="px-4 py-2 text-xs cursor-pointer border-none transition-colors"
              style={{
                background: "transparent",
                color:
                  activeTab === t.key
                    ? "var(--accent)"
                    : "var(--text-secondary)",
                borderBottom:
                  activeTab === t.key
                    ? "2px solid var(--accent)"
                    : "2px solid transparent",
              }}
              onMouseEnter={(e) => {
                if (activeTab !== t.key) e.currentTarget.style.background = "var(--bg-hover)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {activeTab === "body" && (
          <ResponseBody
            bodyText={response.body_text ?? undefined}
            contentType={response.content_type ?? undefined}
          />
        )}
        {activeTab === "headers" && (
          <ResponseHeaders headers={response.headers} />
        )}
        {activeTab === "cookies" && (
          <ResponseCookies headers={response.headers} />
        )}
      </div>
    </div>
  );
}
