import type { QueryParam } from "../../types";

interface Props {
  params: QueryParam[];
  onChange: (params: QueryParam[]) => void;
}

export function QueryParamsEditor({ params, onChange }: Props) {
  const updateParam = (
    index: number,
    field: keyof QueryParam,
    value: string | boolean
  ) => {
    const updated = params.map((p, i) =>
      i === index ? { ...p, [field]: value } : p
    );
    onChange(updated);
  };

  const addParam = () => {
    onChange([...params, { key: "", value: "", enabled: true }]);
  };

  const removeParam = (index: number) => {
    if (params.length <= 1) return;
    onChange(params.filter((_, i) => i !== index));
  };

  return (
    <div className="p-3">
      <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ color: "var(--text-muted)" }}>
            <th className="w-8 p-1"></th>
            <th className="text-left p-1 font-normal">Key</th>
            <th className="text-left p-1 font-normal">Value</th>
            <th className="w-8 p-1"></th>
          </tr>
        </thead>
        <tbody>
          {params.map((param, index) => (
            <tr key={index}>
              <td className="p-1 text-center">
                <input
                  type="checkbox"
                  checked={param.enabled}
                  onChange={(e) =>
                    updateParam(index, "enabled", e.target.checked)
                  }
                  className="cursor-pointer accent-[var(--accent)]"
                />
              </td>
              <td className="p-1">
                <input
                  type="text"
                  value={param.key}
                  onChange={(e) => updateParam(index, "key", e.target.value)}
                  placeholder="Parameter name"
                  className="w-full px-2 py-1.5 rounded text-sm outline-none border border-transparent focus:border-[var(--accent)]"
                  style={{
                    background: "var(--bg-surface)",
                    color: "var(--text-primary)",
                  }}
                />
              </td>
              <td className="p-1">
                <input
                  type="text"
                  value={param.value}
                  onChange={(e) => updateParam(index, "value", e.target.value)}
                  placeholder="Value"
                  className="w-full px-2 py-1.5 rounded text-sm outline-none border border-transparent focus:border-[var(--accent)]"
                  style={{
                    background: "var(--bg-surface)",
                    color: "var(--text-primary)",
                  }}
                />
              </td>
              <td className="p-1 text-center">
                <button
                  onClick={() => removeParam(index)}
                  className="text-[var(--text-muted)] hover:text-[var(--error)] cursor-pointer"
                  style={{ background: "none", border: "none" }}
                >
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        onClick={addParam}
        className="mt-2 px-3 py-1 text-xs rounded cursor-pointer border-none transition-colors"
        style={{
          background: "var(--bg-surface)",
          color: "var(--text-secondary)",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "var(--bg-surface)")}
      >
        + Add Parameter
      </button>
    </div>
  );
}
