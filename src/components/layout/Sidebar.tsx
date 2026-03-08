import { useState } from "react";
import { CollectionTree } from "../collections/CollectionTree";
import { EnvironmentManager } from "../environments/EnvironmentManager";
import type { CollectionItem } from "../../types";

type SidebarTab = "collections" | "environments";

interface Props {
  onOpenRequest: (
    collectionId: string,
    item: CollectionItem & { item_type: "request" }
  ) => void;
  onImport: () => void;
  onExportCollection: (collectionId: string) => void;
}

export function Sidebar({ onOpenRequest, onImport, onExportCollection }: Props) {
  const [activeTab, setActiveTab] = useState<SidebarTab>("collections");

  const tabs: { key: SidebarTab; label: string }[] = [
    { key: "collections", label: "Collections" },
    { key: "environments", label: "Envs" },
  ];

  return (
    <div
      className="flex flex-col h-full"
      style={{
        background: "var(--bg-secondary)",
        borderRight: "1px solid var(--border)",
      }}
    >
      <div
        className="flex border-b"
        style={{ borderColor: "var(--border)" }}
      >
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className="flex-1 py-2 text-[11px] cursor-pointer border-none transition-colors"
            style={{
              background: "transparent",
              color:
                activeTab === t.key
                  ? "var(--accent)"
                  : "var(--text-muted)",
              borderBottom:
                activeTab === t.key
                  ? "2px solid var(--accent)"
                  : "2px solid transparent",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-end px-2 py-1 border-b" style={{ borderColor: "var(--border)" }}>
        <button
          onClick={onImport}
          className="text-[10px] px-2 py-0.5 rounded cursor-pointer border-none transition-colors"
          style={{ background: "var(--bg-surface)", color: "var(--text-secondary)" }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "var(--bg-surface)")}
        >
          Import
        </button>
      </div>

      <div className="flex-1 overflow-hidden">
        {activeTab === "collections" && (
          <CollectionTree onOpenRequest={onOpenRequest} onExportCollection={onExportCollection} />
        )}
        {activeTab === "environments" && <EnvironmentManager />}
      </div>
    </div>
  );
}
