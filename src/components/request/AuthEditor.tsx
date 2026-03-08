import type { AuthConfig, AuthType } from "../../types";

const AUTH_TYPES: { value: AuthType; label: string }[] = [
  { value: "none", label: "No Auth" },
  { value: "bearer", label: "Bearer Token" },
  { value: "basic", label: "Basic Auth" },
  { value: "api_key", label: "API Key" },
];

interface Props {
  auth: AuthConfig;
  onChange: (auth: AuthConfig) => void;
}

export function AuthEditor({ auth, onChange }: Props) {
  const update = (updates: Partial<AuthConfig>) => {
    onChange({ ...auth, ...updates });
  };

  return (
    <div className="p-3">
      <div className="flex gap-1 mb-4">
        {AUTH_TYPES.map((at) => (
          <button
            key={at.value}
            onClick={() => update({ type: at.value })}
            className="px-3 py-1 text-xs rounded cursor-pointer border-none transition-colors"
            style={{
              background:
                auth.type === at.value ? "var(--accent)" : "var(--bg-surface)",
              color:
                auth.type === at.value
                  ? "var(--bg-primary)"
                  : "var(--text-secondary)",
            }}
          >
            {at.label}
          </button>
        ))}
      </div>

      {auth.type === "none" && (
        <div
          className="text-center py-8 text-sm"
          style={{ color: "var(--text-muted)" }}
        >
          This request does not use any authorization
        </div>
      )}

      {auth.type === "bearer" && (
        <div className="space-y-3">
          <label className="block">
            <span
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Token
            </span>
            <input
              type="text"
              value={auth.bearer_token ?? ""}
              onChange={(e) => update({ bearer_token: e.target.value })}
              placeholder="Enter bearer token..."
              className="w-full px-3 py-2 rounded text-sm outline-none font-mono border border-transparent focus:border-[var(--accent)]"
              style={{
                background: "var(--bg-surface)",
                color: "var(--text-primary)",
              }}
            />
          </label>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>
            The token will be sent as: Authorization: Bearer {"<token>"}
          </div>
        </div>
      )}

      {auth.type === "basic" && (
        <div className="space-y-3">
          <label className="block">
            <span
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Username
            </span>
            <input
              type="text"
              value={auth.basic_username ?? ""}
              onChange={(e) => update({ basic_username: e.target.value })}
              placeholder="Username"
              className="w-full px-3 py-2 rounded text-sm outline-none border border-transparent focus:border-[var(--accent)]"
              style={{
                background: "var(--bg-surface)",
                color: "var(--text-primary)",
              }}
            />
          </label>
          <label className="block">
            <span
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Password
            </span>
            <input
              type="password"
              value={auth.basic_password ?? ""}
              onChange={(e) => update({ basic_password: e.target.value })}
              placeholder="Password"
              className="w-full px-3 py-2 rounded text-sm outline-none border border-transparent focus:border-[var(--accent)]"
              style={{
                background: "var(--bg-surface)",
                color: "var(--text-primary)",
              }}
            />
          </label>
        </div>
      )}

      {auth.type === "api_key" && (
        <div className="space-y-3">
          <label className="block">
            <span
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Key
            </span>
            <input
              type="text"
              value={auth.api_key_key ?? ""}
              onChange={(e) => update({ api_key_key: e.target.value })}
              placeholder="e.g. X-API-Key"
              className="w-full px-3 py-2 rounded text-sm outline-none border border-transparent focus:border-[var(--accent)]"
              style={{
                background: "var(--bg-surface)",
                color: "var(--text-primary)",
              }}
            />
          </label>
          <label className="block">
            <span
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Value
            </span>
            <input
              type="text"
              value={auth.api_key_value ?? ""}
              onChange={(e) => update({ api_key_value: e.target.value })}
              placeholder="API key value"
              className="w-full px-3 py-2 rounded text-sm outline-none font-mono border border-transparent focus:border-[var(--accent)]"
              style={{
                background: "var(--bg-surface)",
                color: "var(--text-primary)",
              }}
            />
          </label>
          <label className="block">
            <span
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Add to
            </span>
            <select
              value={auth.api_key_add_to ?? "header"}
              onChange={(e) =>
                update({
                  api_key_add_to: e.target.value as "header" | "query_param",
                })
              }
              className="px-3 py-2 rounded text-sm outline-none cursor-pointer border border-transparent focus:border-[var(--accent)]"
              style={{
                background: "var(--bg-surface)",
                color: "var(--text-primary)",
              }}
            >
              <option value="header">Header</option>
              <option value="query_param">Query Params</option>
            </select>
          </label>
        </div>
      )}
    </div>
  );
}
