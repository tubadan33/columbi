// src/components/shared/ImportDialog.tsx
import { useState } from "react";

export type ImportAction = "new_tab" | "replace_current";

interface Props {
  onConfirm: (action: ImportAction, remember: boolean) => void;
  onCancel: () => void;
}

export function ImportDialog({ onConfirm, onCancel }: Props) {
  const [remember, setRemember] = useState(false);

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-40"
      style={{ background: "rgba(0,0,0,0.5)" }}
    >
      <div
        className="rounded-lg p-5 w-80 shadow-xl"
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
          className="text-xs mb-4"
          style={{ color: "var(--text-secondary)" }}
        >
          Where should this request be opened?
        </p>

        <div className="flex flex-col gap-2 mb-4">
          <button
            onClick={() => onConfirm("new_tab", remember)}
            className="px-3 py-2 rounded text-xs cursor-pointer border-none text-left"
            style={{
              background: "var(--bg-surface)",
              color: "var(--text-primary)",
            }}
          >
            Open in new tab
          </button>
          <button
            onClick={() => onConfirm("replace_current", remember)}
            className="px-3 py-2 rounded text-xs cursor-pointer border-none text-left"
            style={{
              background: "var(--bg-surface)",
              color: "var(--text-primary)",
            }}
          >
            Replace current tab
          </button>
        </div>

        <div className="flex items-center justify-between">
          <label
            className="flex items-center gap-2 text-xs cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Always do this
          </label>
          <button
            onClick={onCancel}
            className="px-3 py-1 rounded text-xs cursor-pointer border-none"
            style={{
              background: "transparent",
              color: "var(--text-muted)",
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
