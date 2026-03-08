import { useState, useRef, useEffect } from "react";

interface Props {
  onCopyAsCurl: () => void;
  onCopyAsJson: () => void;
  onExportFile: () => void;
}

export function ShareButton({ onCopyAsCurl, onCopyAsJson, onExportFile }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="h-10 px-3 text-xs cursor-pointer border border-[var(--border)] border-l-0 transition-colors"
        style={{
          background: "var(--bg-surface)",
          color: "var(--text-secondary)",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "var(--bg-surface)")}
        title="Share request"
      >
        Share
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-1 rounded-lg shadow-xl py-1 z-30 min-w-[160px]"
          style={{
            background: "var(--bg-primary)",
            border: "1px solid var(--border)",
          }}
        >
          <button
            onClick={() => { onCopyAsCurl(); setOpen(false); }}
            className="w-full px-3 py-2 text-xs text-left cursor-pointer border-none transition-colors"
            style={{ background: "transparent", color: "var(--text-primary)" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            Copy as cURL
          </button>
          <button
            onClick={() => { onCopyAsJson(); setOpen(false); }}
            className="w-full px-3 py-2 text-xs text-left cursor-pointer border-none transition-colors"
            style={{ background: "transparent", color: "var(--text-primary)" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            Copy as JSON
          </button>
          <div style={{ borderTop: "1px solid var(--border)", margin: "2px 0" }} />
          <button
            onClick={() => { onExportFile(); setOpen(false); }}
            className="w-full px-3 py-2 text-xs text-left cursor-pointer border-none transition-colors"
            style={{ background: "transparent", color: "var(--text-primary)" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            Export to file...
          </button>
        </div>
      )}
    </div>
  );
}
