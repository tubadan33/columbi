import { MethodSelector } from "./MethodSelector";
import { ShareButton } from "./ShareButton";
import { isCurl } from "../../lib/curl";
import { isColumbiJson } from "../../lib/sharing";
import type { HttpMethod } from "../../types";

interface Props {
  method: HttpMethod;
  url: string;
  loading: boolean;
  useHttps: boolean;
  onMethodChange: (method: HttpMethod) => void;
  onUrlChange: (url: string) => void;
  onHttpsChange: (useHttps: boolean) => void;
  onCopyAsCurl: () => void;
  onCopyAsJson: () => void;
  onExportFile: () => void;
  onImportDetected: (text: string) => void;
  onSend: () => void;
}

export function UrlBar({
  method,
  url,
  loading,
  useHttps,
  onMethodChange,
  onUrlChange,
  onHttpsChange,
  onCopyAsCurl,
  onCopyAsJson,
  onExportFile,
  onImportDetected,
  onSend,
}: Props) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      onSend();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData("text");
    if (isCurl(text) || isColumbiJson(text)) {
      e.preventDefault();
      onImportDetected(text);
    }
    // Otherwise let normal paste happen
  };

  // Strip protocol prefix for display if present
  const displayUrl = url.replace(/^https?:\/\//, "");

  const handleUrlInput = (value: string) => {
    // If user pastes/types a full URL with protocol, preserve it
    if (value.match(/^https?:\/\//)) {
      onHttpsChange(value.startsWith("https://"));
      onUrlChange(value);
    } else {
      onUrlChange(value);
    }
  };

  const protocol = useHttps ? "https://" : "http://";

  return (
    <div className="flex items-center gap-0 p-3">
      <MethodSelector value={method} onChange={onMethodChange} />
      <div
        className="flex items-center flex-1 h-10 border border-[var(--border)]"
        style={{ background: "var(--bg-surface)" }}
      >
        <button
          onClick={() => onHttpsChange(!useHttps)}
          className="h-full px-2 text-xs font-mono cursor-pointer border-none shrink-0 transition-colors"
          style={{
            background: "var(--bg-secondary)",
            color: useHttps ? "var(--success)" : "var(--text-muted)",
            borderRight: "1px solid var(--border)",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "var(--bg-secondary)")}
          title={`Click to switch to ${useHttps ? "HTTP" : "HTTPS"}`}
        >
          {protocol}
        </button>
        <input
          type="text"
          value={displayUrl}
          onChange={(e) => handleUrlInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder="Enter URL or paste cURL..."
          className="flex-1 h-full px-3 border-none outline-none text-sm"
          style={{
            background: "transparent",
            color: "var(--text-primary)",
          }}
        />
      </div>
      <ShareButton
        onCopyAsCurl={onCopyAsCurl}
        onCopyAsJson={onCopyAsJson}
        onExportFile={onExportFile}
      />
      <button
        onClick={onSend}
        disabled={loading || !url.trim()}
        className="h-10 px-6 rounded-r-lg font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        style={{
          background: loading ? "var(--bg-hover)" : "var(--accent)",
          color: "var(--bg-primary)",
        }}
        onMouseEnter={(e) => {
          if (!loading) e.currentTarget.style.opacity = "0.85";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.opacity = "1";
        }}
      >
        {loading ? "Sending..." : "Send"}
      </button>
    </div>
  );
}
