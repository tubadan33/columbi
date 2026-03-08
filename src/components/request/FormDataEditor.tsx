import type { FormDataField } from "../../types";

interface Props {
  fields: FormDataField[];
  onChange: (fields: FormDataField[]) => void;
}

export function FormDataEditor({ fields, onChange }: Props) {
  const updateField = (
    index: number,
    field: keyof FormDataField,
    value: string | boolean
  ) => {
    const updated = fields.map((f, i) =>
      i === index ? { ...f, [field]: value } : f
    );
    onChange(updated);
  };

  const addField = () => {
    onChange([...fields, { key: "", value: "", enabled: true, type: "text" }]);
  };

  const removeField = (index: number) => {
    if (fields.length <= 1) return;
    onChange(fields.filter((_, i) => i !== index));
  };

  return (
    <div>
      <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ color: "var(--text-muted)" }}>
            <th className="w-8 p-1"></th>
            <th className="text-left p-1 font-normal">Key</th>
            <th className="text-left p-1 font-normal">Value</th>
            <th className="text-left p-1 font-normal w-20">Type</th>
            <th className="w-8 p-1"></th>
          </tr>
        </thead>
        <tbody>
          {fields.map((field, index) => (
            <tr key={index}>
              <td className="p-1 text-center">
                <input
                  type="checkbox"
                  checked={field.enabled}
                  onChange={(e) =>
                    updateField(index, "enabled", e.target.checked)
                  }
                  className="cursor-pointer accent-[var(--accent)]"
                />
              </td>
              <td className="p-1">
                <input
                  type="text"
                  value={field.key}
                  onChange={(e) => updateField(index, "key", e.target.value)}
                  placeholder="Key"
                  className="w-full px-2 py-1.5 rounded text-sm outline-none border border-transparent focus:border-[var(--accent)]"
                  style={{
                    background: "var(--bg-surface)",
                    color: "var(--text-primary)",
                  }}
                />
              </td>
              <td className="p-1">
                <input
                  type={field.type === "file" ? "file" : "text"}
                  value={field.type === "file" ? undefined : field.value}
                  onChange={(e) => {
                    if (field.type === "file") {
                      const file = e.target.files?.[0];
                      if (file) updateField(index, "value", file.name);
                    } else {
                      updateField(index, "value", e.target.value);
                    }
                  }}
                  placeholder="Value"
                  className="w-full px-2 py-1.5 rounded text-sm outline-none border border-transparent focus:border-[var(--accent)]"
                  style={{
                    background: "var(--bg-surface)",
                    color: "var(--text-primary)",
                  }}
                />
              </td>
              <td className="p-1">
                <select
                  value={field.type}
                  onChange={(e) =>
                    updateField(
                      index,
                      "type",
                      e.target.value as "text" | "file"
                    )
                  }
                  className="px-2 py-1.5 rounded text-xs outline-none cursor-pointer border-none"
                  style={{
                    background: "var(--bg-surface)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <option value="text">Text</option>
                  <option value="file">File</option>
                </select>
              </td>
              <td className="p-1 text-center">
                <button
                  onClick={() => removeField(index)}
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
        onClick={addField}
        className="mt-2 px-3 py-1 text-xs rounded cursor-pointer border-none transition-colors"
        style={{
          background: "var(--bg-surface)",
          color: "var(--text-secondary)",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "var(--bg-surface)")}
      >
        + Add Field
      </button>
    </div>
  );
}
