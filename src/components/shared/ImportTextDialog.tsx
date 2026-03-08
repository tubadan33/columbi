import { useState } from "react";

interface Props {
  onImportText: (text: string) => void;
  onClose: () => void;
}

export function ImportTextDialog({ onImportText, onClose }: Props) {
  const [text, setText] = useState("");

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-40"
      style={{ background: "rgba(0,0,0,0.5)" }}
    >
      <div
        className="rounded-lg p-5 w-[500px] shadow-xl"
        style={{
          background: "var(--bg-primary)",
          border: "1px solid var(--border)",
        }}
      >
        <h3
          className="text-sm font-semibold mb-3"
          style={{ color: "var(--text-primary)" }}
        >
          Import Request
        </h3>
        <p
          className="text-xs mb-3"
          style={{ color: "var(--text-secondary)" }}
        >
          Paste a cURL command or Columbi JSON below:
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"curl -X GET 'https://api.example.com/data' \\\n  -H 'Authorization: Bearer token'"}
          className="w-full h-40 px-3 py-2 rounded text-xs font-mono outline-none resize-none border border-transparent focus:border-[var(--accent)]"
          style={{
            background: "var(--bg-surface)",
            color: "var(--text-primary)",
          }}
          autoFocus
        />
        <div className="flex justify-end gap-2 mt-3">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded text-xs cursor-pointer border-none"
            style={{
              background: "transparent",
              color: "var(--text-muted)",
            }}
          >
            Cancel
          </button>
          <button
            onClick={() => { if (text.trim()) onImportText(text.trim()); }}
            disabled={!text.trim()}
            className="px-3 py-1.5 rounded text-xs cursor-pointer border-none disabled:opacity-50"
            style={{
              background: "var(--accent)",
              color: "var(--bg-primary)",
            }}
          >
            Import
          </button>
        </div>
      </div>
    </div>
  );
}
