import type { RequestBodyType, FormDataField } from "../../types";
import { FormDataEditor } from "./FormDataEditor";

const BODY_TYPES: { value: RequestBodyType; label: string }[] = [
  { value: "none", label: "None" },
  { value: "json", label: "JSON" },
  { value: "raw", label: "Raw" },
  { value: "form_data", label: "Form Data" },
  { value: "url_encoded", label: "x-www-form-urlencoded" },
  { value: "graphql", label: "GraphQL" },
];

interface Props {
  bodyType: RequestBodyType;
  body: string;
  formFields: FormDataField[];
  onBodyTypeChange: (type: RequestBodyType) => void;
  onBodyChange: (body: string) => void;
  onFormFieldsChange: (fields: FormDataField[]) => void;
}

export function BodyEditor({
  bodyType,
  body,
  formFields,
  onBodyTypeChange,
  onBodyChange,
  onFormFieldsChange,
}: Props) {
  // For GraphQL, we store query and variables as a JSON string in `body`
  let graphqlQuery = "";
  let graphqlVariables = "";
  if (bodyType === "graphql") {
    try {
      const parsed = JSON.parse(body);
      graphqlQuery = parsed.query ?? "";
      graphqlVariables = parsed.variables ?? "";
    } catch {
      graphqlQuery = body;
    }
  }

  const updateGraphql = (field: "query" | "variables", value: string) => {
    const current =
      bodyType === "graphql"
        ? (() => {
            try {
              return JSON.parse(body);
            } catch {
              return { query: body, variables: "" };
            }
          })()
        : { query: "", variables: "" };
    current[field] = value;
    onBodyChange(JSON.stringify(current));
  };

  return (
    <div className="p-3">
      <div className="flex gap-1 mb-3">
        {BODY_TYPES.map((bt) => (
          <button
            key={bt.value}
            onClick={() => onBodyTypeChange(bt.value)}
            className="px-3 py-1 text-xs rounded cursor-pointer border-none transition-colors"
            style={{
              background:
                bodyType === bt.value ? "var(--accent)" : "var(--bg-surface)",
              color:
                bodyType === bt.value
                  ? "var(--bg-primary)"
                  : "var(--text-secondary)",
            }}
            onMouseEnter={(e) => {
              if (bodyType !== bt.value) e.currentTarget.style.background = "var(--bg-hover)";
            }}
            onMouseLeave={(e) => {
              if (bodyType !== bt.value) e.currentTarget.style.background = "var(--bg-surface)";
            }}
          >
            {bt.label}
          </button>
        ))}
      </div>

      {bodyType === "none" && (
        <div
          className="text-center py-8 text-sm"
          style={{ color: "var(--text-muted)" }}
        >
          This request does not have a body
        </div>
      )}

      {(bodyType === "json" || bodyType === "raw") && (
        <textarea
          value={body}
          onChange={(e) => onBodyChange(e.target.value)}
          placeholder={
            bodyType === "json"
              ? '{\n  "key": "value"\n}'
              : "Enter request body..."
          }
          className="w-full h-48 p-3 rounded text-sm outline-none resize-y font-mono border border-transparent focus:border-[var(--accent)]"
          style={{
            background: "var(--bg-surface)",
            color: "var(--text-primary)",
          }}
          spellCheck={false}
        />
      )}

      {(bodyType === "form_data" || bodyType === "url_encoded") && (
        <FormDataEditor fields={formFields} onChange={onFormFieldsChange} />
      )}

      {bodyType === "graphql" && (
        <div className="space-y-3">
          <div>
            <span
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Query
            </span>
            <textarea
              value={graphqlQuery}
              onChange={(e) => updateGraphql("query", e.target.value)}
              placeholder={"query {\n  users {\n    id\n    name\n  }\n}"}
              className="w-full h-36 p-3 rounded text-sm outline-none resize-y font-mono border border-transparent focus:border-[var(--accent)]"
              style={{
                background: "var(--bg-surface)",
                color: "var(--text-primary)",
              }}
              spellCheck={false}
            />
          </div>
          <div>
            <span
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Variables (JSON)
            </span>
            <textarea
              value={graphqlVariables}
              onChange={(e) => updateGraphql("variables", e.target.value)}
              placeholder='{\n  "id": 1\n}'
              className="w-full h-20 p-3 rounded text-sm outline-none resize-y font-mono border border-transparent focus:border-[var(--accent)]"
              style={{
                background: "var(--bg-surface)",
                color: "var(--text-primary)",
              }}
              spellCheck={false}
            />
          </div>
        </div>
      )}

      {bodyType === "binary" && (
        <div
          className="text-center py-8 text-sm"
          style={{ color: "var(--text-muted)" }}
        >
          Binary file upload — coming soon
        </div>
      )}
    </div>
  );
}
