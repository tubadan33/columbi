import type { HttpMethod } from "../../types";

const METHODS: HttpMethod[] = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
  "HEAD",
];

const METHOD_COLORS: Record<HttpMethod, string> = {
  GET: "var(--method-get)",
  POST: "var(--method-post)",
  PUT: "var(--method-put)",
  PATCH: "var(--method-patch)",
  DELETE: "var(--method-delete)",
  OPTIONS: "var(--method-options)",
  HEAD: "var(--method-head)",
};

interface Props {
  value: HttpMethod;
  onChange: (method: HttpMethod) => void;
}

export function MethodSelector({ value, onChange }: Props) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as HttpMethod)}
      className="h-10 px-3 rounded-l-lg border border-[var(--border)] font-bold text-sm cursor-pointer outline-none appearance-none pr-6"
      style={{
        background: "var(--bg-secondary)",
        color: METHOD_COLORS[value],
        borderRight: "none",
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236c7086' d='M3 5l3 3 3-3'/%3E%3C/svg%3E")`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 6px center",
      }}
    >
      {METHODS.map((m) => (
        <option
          key={m}
          value={m}
          style={{
            color: METHOD_COLORS[m],
            background: "var(--bg-secondary)",
          }}
        >
          {m}
        </option>
      ))}
    </select>
  );
}
