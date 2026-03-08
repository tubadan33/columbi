import { useEffect, useState } from "react";
import { useEnvironmentStore } from "../../stores/environmentStore";
import type { Environment, EnvironmentVariable } from "../../types";

export function EnvironmentManager() {
  const {
    environments,
    activeEnvironmentId,
    fetchEnvironments,
    createEnvironment,
    saveEnvironment,
    deleteEnvironment,
    setActiveEnvironment,
  } = useEnvironmentStore();

  const [editingEnv, setEditingEnv] = useState<Environment | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    fetchEnvironments();
  }, [fetchEnvironments]);

  const handleCreate = async () => {
    const name = newName.trim();
    if (!name) return;
    await createEnvironment(name);
    setNewName("");
    setShowCreate(false);
  };

  const handleSaveEdit = async () => {
    if (!editingEnv) return;
    await saveEnvironment(editingEnv);
    setEditingEnv(null);
  };

  const updateVariable = (
    index: number,
    field: keyof EnvironmentVariable,
    value: string | boolean
  ) => {
    if (!editingEnv) return;
    const vars = editingEnv.variables.map((v, i) =>
      i === index ? { ...v, [field]: value } : v
    );
    setEditingEnv({ ...editingEnv, variables: vars });
  };

  const addVariable = () => {
    if (!editingEnv) return;
    setEditingEnv({
      ...editingEnv,
      variables: [
        ...editingEnv.variables,
        { key: "", value: "", enabled: true, secret: false },
      ],
    });
  };

  const removeVariable = (index: number) => {
    if (!editingEnv) return;
    setEditingEnv({
      ...editingEnv,
      variables: editingEnv.variables.filter((_, i) => i !== index),
    });
  };

  // Editing view
  if (editingEnv) {
    return (
      <div className="flex flex-col h-full">
        <div
          className="flex items-center justify-between px-3 py-2 border-b"
          style={{ borderColor: "var(--border)" }}
        >
          <button
            onClick={() => setEditingEnv(null)}
            className="text-xs cursor-pointer border-none transition-colors"
            style={{ background: "none", color: "var(--text-muted)" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--text-primary)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
          >
            ← Back
          </button>
          <span className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
            {editingEnv.name}
          </span>
          <button
            onClick={handleSaveEdit}
            className="text-xs cursor-pointer border-none px-2 py-0.5 rounded transition-opacity"
            style={{ background: "var(--accent)", color: "var(--bg-primary)" }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.85")}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
          >
            Save
          </button>
        </div>
        <div className="flex-1 overflow-auto p-2">
          {editingEnv.variables.map((v, index) => (
            <div key={index} className="flex gap-1 mb-1">
              <input
                type="checkbox"
                checked={v.enabled}
                onChange={(e) =>
                  updateVariable(index, "enabled", e.target.checked)
                }
                className="cursor-pointer accent-[var(--accent)] mt-1.5"
              />
              <input
                type="text"
                value={v.key}
                onChange={(e) => updateVariable(index, "key", e.target.value)}
                placeholder="Key"
                className="flex-1 px-2 py-1 rounded text-xs outline-none border border-transparent focus:border-[var(--accent)]"
                style={{
                  background: "var(--bg-surface)",
                  color: "var(--text-primary)",
                }}
              />
              <input
                type={v.secret ? "password" : "text"}
                value={v.value}
                onChange={(e) => updateVariable(index, "value", e.target.value)}
                placeholder="Value"
                className="flex-1 px-2 py-1 rounded text-xs outline-none font-mono border border-transparent focus:border-[var(--accent)]"
                style={{
                  background: "var(--bg-surface)",
                  color: "var(--text-primary)",
                }}
              />
              <button
                onClick={() => removeVariable(index)}
                className="text-xs cursor-pointer border-none px-1"
                style={{ background: "none", color: "var(--text-muted)" }}
              >
                ×
              </button>
            </div>
          ))}
          <button
            onClick={addVariable}
            className="mt-2 px-2 py-1 text-xs rounded cursor-pointer border-none transition-colors"
            style={{
              background: "var(--bg-surface)",
              color: "var(--text-secondary)",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "var(--bg-surface)")}
          >
            + Add Variable
          </button>
        </div>
      </div>
    );
  }

  // List view
  return (
    <div className="flex flex-col h-full">
      <div
        className="flex items-center justify-between px-3 py-2 border-b"
        style={{ borderColor: "var(--border)" }}
      >
        <span className="text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
          Environments
        </span>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="text-sm cursor-pointer border-none px-1 transition-colors"
          style={{ background: "none", color: "var(--text-muted)" }}
          title="New Environment"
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
            placeholder="Environment name"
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
        {environments.length === 0 && (
          <div
            className="text-center py-6 text-xs"
            style={{ color: "var(--text-muted)" }}
          >
            No environments yet
          </div>
        )}
        {environments.map((env) => (
          <div
            key={env.id}
            className="flex items-center gap-2 px-3 py-1.5 text-xs select-none group"
            style={{ color: "var(--text-primary)" }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.background = "var(--bg-hover)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = "transparent")
            }
          >
            <input
              type="radio"
              name="active-env"
              checked={activeEnvironmentId === env.id}
              onChange={() =>
                setActiveEnvironment(
                  activeEnvironmentId === env.id ? null : env.id
                )
              }
              className="cursor-pointer accent-[var(--accent)]"
            />
            <span
              className="flex-1 truncate cursor-pointer"
              onClick={() => setEditingEnv({ ...env })}
            >
              {env.name}
            </span>
            <span
              className="text-[10px]"
              style={{ color: "var(--text-muted)" }}
            >
              {env.variables.length} vars
            </span>
            <button
              onClick={() => {
                if (confirm(`Delete "${env.name}"?`))
                  deleteEnvironment(env.id);
              }}
              className="opacity-0 group-hover:opacity-100 text-xs cursor-pointer border-none p-0"
              style={{ background: "none", color: "var(--text-muted)" }}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
