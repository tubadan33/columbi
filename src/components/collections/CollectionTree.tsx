import { useEffect, useState } from "react";
import { useCollectionStore } from "../../stores/collectionStore";
import { CollectionItem } from "./CollectionItem";
import type {
  CollectionItem as CollectionItemType,
  CollectionSummary,
} from "../../types";

interface Props {
  onOpenRequest: (
    collectionId: string,
    item: CollectionItemType & { item_type: "request" }
  ) => void;
  onExportCollection: (collectionId: string) => void;
}

export function CollectionTree({ onOpenRequest, onExportCollection }: Props) {
  const {
    summaries,
    expandedCollections,
    fetchCollections,
    expandCollection,
    collapseCollection,
    createCollection,
    deleteCollection,
    addFolder,
    deleteItem,
  } = useCollectionStore();

  const [newName, setNewName] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    fetchCollections();
  }, [fetchCollections]);

  const handleCreate = async () => {
    const name = newName.trim();
    if (!name) return;
    await createCollection(name);
    setNewName("");
    setShowCreate(false);
  };

  const toggleCollection = (summary: CollectionSummary) => {
    if (expandedCollections[summary.id]) {
      collapseCollection(summary.id);
    } else {
      expandCollection(summary.id);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div
        className="flex items-center justify-between px-3 py-2 border-b"
        style={{ borderColor: "var(--border)" }}
      >
        <span className="text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
          Collections
        </span>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="text-sm cursor-pointer border-none px-1 transition-colors"
          style={{ background: "none", color: "var(--text-muted)" }}
          title="New Collection"
          onMouseEnter={(e) => (e.currentTarget.style.color = "var(--text-primary)")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
        >
          +
        </button>
      </div>

      {showCreate && (
        <div className="px-3 py-2 flex gap-1">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            placeholder="Collection name"
            className="flex-1 px-2 py-1 rounded text-xs outline-none border border-transparent focus:border-[var(--accent)]"
            style={{
              background: "var(--bg-surface)",
              color: "var(--text-primary)",
            }}
            autoFocus
          />
          <button
            onClick={handleCreate}
            className="px-2 py-1 text-xs rounded cursor-pointer border-none"
            style={{ background: "var(--accent)", color: "var(--bg-primary)" }}
          >
            Add
          </button>
        </div>
      )}

      <div className="flex-1 overflow-auto">
        {summaries.length === 0 && (
          <div
            className="text-center py-6 text-xs"
            style={{ color: "var(--text-muted)" }}
          >
            No collections yet
          </div>
        )}
        {summaries.map((summary) => {
          const expanded = expandedCollections[summary.id];
          return (
            <div key={summary.id}>
              <div
                onClick={() => toggleCollection(summary)}
                className="flex items-center gap-2 px-3 py-1.5 cursor-pointer text-xs select-none"
                style={{ color: "var(--text-primary)" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "var(--bg-hover)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "transparent")
                }
              >
                <span
                  className="text-[10px]"
                  style={{
                    color: "var(--text-muted)",
                    transform: expanded ? "rotate(90deg)" : "none",
                    transition: "transform 0.15s",
                    display: "inline-block",
                  }}
                >
                  ▶
                </span>
                <span className="flex-1 truncate">{summary.name}</span>
                <span
                  className="text-[10px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  {summary.request_count}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onExportCollection(summary.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-[10px] cursor-pointer border-none p-0"
                  style={{ background: "none", color: "var(--text-muted)" }}
                  title="Export collection"
                >
                  ↗
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Delete "${summary.name}"?`))
                      deleteCollection(summary.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-xs cursor-pointer border-none p-0 hover:text-[var(--error)]"
                  style={{ background: "none", color: "var(--text-muted)" }}
                >
                  ×
                </button>
              </div>

              {expanded && (
                <div className="pl-2">
                  {expanded.items.map((item) => (
                    <CollectionItem
                      key={
                        item.item_type === "request" ? item.id : item.id
                      }
                      item={item}
                      collectionId={summary.id}
                      depth={1}
                      onOpenRequest={onOpenRequest}
                      onAddFolder={(parentPath) => {
                        const name = prompt("Folder name:");
                        if (name) addFolder(summary.id, parentPath, name);
                      }}
                      onDeleteItem={(itemId) => {
                        if (confirm("Delete this item?"))
                          deleteItem(summary.id, itemId);
                      }}
                    />
                  ))}
                  {expanded.items.length === 0 && (
                    <div
                      className="text-[10px] px-6 py-1"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Empty collection
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
