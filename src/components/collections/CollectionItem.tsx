import { useState } from "react";
import type { CollectionItem as CollectionItemType } from "../../types";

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
  item: CollectionItemType;
  collectionId: string;
  depth: number;
  parentPath?: string[];
  onOpenRequest: (
    collectionId: string,
    item: CollectionItemType & { item_type: "request" }
  ) => void;
  onAddFolder: (parentPath: string[]) => void;
  onDeleteItem: (itemId: string) => void;
}

export function CollectionItem({
  item,
  collectionId,
  depth,
  parentPath = [],
  onOpenRequest,
  onAddFolder,
  onDeleteItem,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const paddingLeft = depth * 12 + 12;

  if (item.item_type === "request") {
    return (
      <div
        onClick={() => onOpenRequest(collectionId, item)}
        className="flex items-center gap-2 py-1 pr-2 cursor-pointer text-xs select-none group"
        style={{ paddingLeft, color: "var(--text-primary)" }}
        onMouseEnter={(e) =>
          (e.currentTarget.style.background = "var(--bg-hover)")
        }
        onMouseLeave={(e) =>
          (e.currentTarget.style.background = "transparent")
        }
      >
        <span
          className="text-[9px] font-bold w-8 shrink-0"
          style={{ color: METHOD_COLORS[item.method] || "var(--text-muted)" }}
        >
          {item.method}
        </span>
        <span className="flex-1 truncate">{item.name}</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDeleteItem(item.id);
          }}
          className="opacity-0 group-hover:opacity-100 text-xs cursor-pointer border-none p-0"
          style={{ background: "none", color: "var(--text-muted)" }}
        >
          ×
        </button>
      </div>
    );
  }

  // Folder
  const currentPath = [...parentPath, item.id];
  return (
    <div>
      <div
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 py-1 pr-2 cursor-pointer text-xs select-none group"
        style={{ paddingLeft, color: "var(--text-primary)" }}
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
        <span className="flex-1 truncate">{item.name}</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onAddFolder(currentPath);
          }}
          className="opacity-0 group-hover:opacity-100 text-xs cursor-pointer border-none p-0"
          style={{ background: "none", color: "var(--text-muted)" }}
          title="Add subfolder"
        >
          +
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDeleteItem(item.id);
          }}
          className="opacity-0 group-hover:opacity-100 text-xs cursor-pointer border-none p-0"
          style={{ background: "none", color: "var(--text-muted)" }}
        >
          ×
        </button>
      </div>

      {expanded &&
        item.items.map((child) => (
          <CollectionItem
            key={child.item_type === "request" ? child.id : child.id}
            item={child}
            collectionId={collectionId}
            depth={depth + 1}
            parentPath={currentPath}
            onOpenRequest={onOpenRequest}
            onAddFolder={onAddFolder}
            onDeleteItem={onDeleteItem}
          />
        ))}
    </div>
  );
}
