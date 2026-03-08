import { useState, useCallback, useRef } from "react";
import { UrlBar } from "./UrlBar";
import { QueryParamsEditor } from "./QueryParamsEditor";
import { HeadersEditor } from "./HeadersEditor";
import { BodyEditor } from "./BodyEditor";
import { AuthEditor } from "./AuthEditor";
import { parseParamsFromUrl, buildUrlWithParams } from "../../lib/params";
import type { Tab, QueryParam, AuthConfig, FormDataField } from "../../types";

type RequestTab = "params" | "headers" | "body" | "auth";

interface Props {
  tab: Tab;
  loading: boolean;
  onMethodChange: (method: Tab["method"]) => void;
  onUrlChange: (url: string) => void;
  onUrlAndParamsChange: (url: string, params: QueryParam[]) => void;
  onHeadersChange: (headers: Tab["headers"]) => void;
  onBodyTypeChange: (bodyType: Tab["bodyType"]) => void;
  onBodyChange: (body: string) => void;
  onFormFieldsChange: (fields: FormDataField[]) => void;
  onAuthChange: (auth: AuthConfig) => void;
  onHttpsChange: (useHttps: boolean) => void;
  onCopyAsCurl: () => void;
  onCopyAsJson: () => void;
  onExportFile: () => void;
  onImportDetected: (text: string) => void;
  onSend: () => void;
}

export function RequestPanel({
  tab,
  loading,
  onMethodChange,
  onUrlChange,
  onUrlAndParamsChange,
  onHeadersChange,
  onBodyTypeChange,
  onBodyChange,
  onFormFieldsChange,
  onAuthChange,
  onHttpsChange,
  onCopyAsCurl,
  onCopyAsJson,
  onExportFile,
  onImportDetected,
  onSend,
}: Props) {
  const [activeTab, setActiveTab] = useState<RequestTab>("params");

  // Track whether URL changes come from params editor to avoid infinite loops
  const updatingFromParams = useRef(false);

  // When URL changes in the URL bar, parse params from it
  const handleUrlChange = useCallback(
    (url: string) => {
      if (updatingFromParams.current) return;
      const params = parseParamsFromUrl(url);
      if (params.length > 0) {
        onUrlAndParamsChange(url, [...params, { key: "", value: "", enabled: true }]);
      } else {
        onUrlChange(url);
      }
    },
    [onUrlChange, onUrlAndParamsChange]
  );

  // When params change in the editor, rebuild URL
  const handleParamsChange = useCallback(
    (params: QueryParam[]) => {
      updatingFromParams.current = true;
      const newUrl = buildUrlWithParams(tab.url, params);
      onUrlAndParamsChange(newUrl, params);
      // Reset flag after state update
      setTimeout(() => {
        updatingFromParams.current = false;
      }, 0);
    },
    [tab.url, onUrlAndParamsChange]
  );

  const paramCount = tab.params.filter((p) => p.key.trim()).length;
  const headerCount = tab.headers.filter((h) => h.key.trim()).length;

  const tabs: { key: RequestTab; label: string; badge?: number }[] = [
    { key: "params", label: "Params", badge: paramCount || undefined },
    { key: "headers", label: "Headers", badge: headerCount || undefined },
    { key: "body", label: "Body" },
    { key: "auth", label: "Auth" },
  ];

  return (
    <div className="flex flex-col h-full">
      <UrlBar
        method={tab.method}
        url={tab.url}
        loading={loading}
        useHttps={tab.useHttps}
        onMethodChange={onMethodChange}
        onUrlChange={handleUrlChange}
        onHttpsChange={onHttpsChange}
        onCopyAsCurl={onCopyAsCurl}
        onCopyAsJson={onCopyAsJson}
        onExportFile={onExportFile}
        onImportDetected={onImportDetected}
        onSend={onSend}
      />

      <div
        className="flex border-b"
        style={{ borderColor: "var(--border)" }}
      >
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
            {t.badge != null && (
              <span
                className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px]"
                style={{
                  background: "var(--bg-hover)",
                  color: "var(--text-muted)",
                }}
              >
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto">
        {activeTab === "params" && (
          <QueryParamsEditor
            params={tab.params}
            onChange={handleParamsChange}
          />
        )}
        {activeTab === "headers" && (
          <HeadersEditor headers={tab.headers} onChange={onHeadersChange} />
        )}
        {activeTab === "body" && (
          <BodyEditor
            bodyType={tab.bodyType}
            body={tab.body}
            formFields={tab.formFields}
            onBodyTypeChange={onBodyTypeChange}
            onBodyChange={onBodyChange}
            onFormFieldsChange={onFormFieldsChange}
          />
        )}
        {activeTab === "auth" && (
          <AuthEditor auth={tab.auth} onChange={onAuthChange} />
        )}
      </div>
    </div>
  );
}
