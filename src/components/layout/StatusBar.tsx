import { useEnvironmentStore } from "../../stores/environmentStore";
import { useWorkspaceStore } from "../../stores/workspaceStore";

export function StatusBar() {
  const { environments, activeEnvironmentId, setActiveEnvironment } =
    useEnvironmentStore();
  const { config } = useWorkspaceStore();

  const activeEnv = environments.find((e) => e.id === activeEnvironmentId);

  return (
    <div
      className="flex items-center justify-between px-3 h-7 text-[11px] shrink-0"
      style={{
        background: "var(--bg-secondary)",
        borderTop: "1px solid var(--border)",
        color: "var(--text-muted)",
      }}
    >
      <span>{config?.name ?? "No workspace"}</span>
      <div className="flex items-center gap-2">
        <span>Env:</span>
        <select
          value={activeEnvironmentId ?? ""}
          onChange={(e) =>
            setActiveEnvironment(e.target.value || null)
          }
          className="px-1 py-0 text-[11px] rounded cursor-pointer border-none outline-none appearance-none pr-4"
          style={{
            background: "var(--bg-surface)",
            color: activeEnv ? "var(--success)" : "var(--text-muted)",
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='5' viewBox='0 0 8 5'%3E%3Cpath fill='%236c7086' d='M0 0l4 5 4-5z'/%3E%3C/svg%3E")`,
            backgroundRepeat: "no-repeat",
            backgroundPosition: "right 4px center",
          }}
        >
          <option value="" style={{ background: "var(--bg-surface)", color: "var(--text-muted)" }}>No Environment</option>
          {environments.map((env) => (
            <option key={env.id} value={env.id} style={{ background: "var(--bg-surface)", color: "var(--text-primary)" }}>
              {env.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
