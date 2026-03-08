import type { Tab } from "../../types";

const METHOD_COLORS: Record<string, string> = {
  GET: "var(--method-get)",
  POST: "var(--method-post)",
  PUT: "var(--method-put)",
  PATCH: "var(--method-patch)",
  DELETE: "var(--method-delete)",
  OPTIONS: "var(--method-options)",
  HEAD: "var(--method-head)",
};

interface Props {
  tabs: Tab[];
  activeTabId: string | null;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
}

export function TabBar({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onNewTab,
}: Props) {
  return (
    <div
      className="flex items-center h-9 overflow-x-auto"
      style={{
        background: "var(--bg-secondary)",
        borderBottom: "1px solid var(--border)",
      }}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTabId;
        return (
          <div
            key={tab.id}
            onClick={() => onSelectTab(tab.id)}
            className="flex items-center gap-2 px-3 h-full cursor-pointer text-xs select-none shrink-0 border-r transition-colors"
            style={{
              background: isActive ? "var(--bg-primary)" : "transparent",
              color: isActive ? "var(--text-primary)" : "var(--text-muted)",
              borderColor: "var(--border)",
              borderBottom: isActive
                ? "2px solid var(--accent)"
                : "2px solid transparent",
            }}
            onMouseEnter={(e) => {
              if (!isActive) e.currentTarget.style.background = "var(--bg-hover)";
            }}
            onMouseLeave={(e) => {
              if (!isActive) e.currentTarget.style.background = "transparent";
            }}
          >
            <span
              className="text-[10px] font-bold"
              style={{ color: METHOD_COLORS[tab.method] || "var(--text-muted)" }}
            >
              {tab.method}
            </span>
            <span className="max-w-[120px] truncate">
              {tab.url || tab.name}
            </span>
            {tab.isDirty && (
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--warning)]" />
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onCloseTab(tab.id);
              }}
              className="ml-1 opacity-50 hover:opacity-100 text-xs cursor-pointer border-none p-0"
              style={{ background: "none", color: "inherit" }}
            >
              ×
            </button>
          </div>
        );
      })}

      <button
        onClick={onNewTab}
        className="px-3 h-full text-sm cursor-pointer border-none flex items-center transition-colors"
        style={{
          background: "transparent",
          color: "var(--text-muted)",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        title="New Tab (Ctrl+T)"
      >
        +
      </button>
    </div>
  );
}
