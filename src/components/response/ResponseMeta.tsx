import type { ResponseData } from "../../types";

interface Props {
  response: ResponseData;
}

function statusColor(status: number): string {
  if (status < 300) return "var(--success)";
  if (status < 400) return "var(--warning)";
  return "var(--error)";
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatTime(ms: number): string {
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function ResponseMeta({ response }: Props) {
  return (
    <div className="flex items-center gap-3 px-3 py-2">
      <span
        className="px-2 py-0.5 rounded text-xs font-bold"
        style={{
          background: statusColor(response.status) + "20",
          color: statusColor(response.status),
        }}
      >
        {response.status} {response.status_text}
      </span>
      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
        {formatTime(response.elapsed_ms)}
      </span>
      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
        {formatSize(response.size_bytes)}
      </span>
    </div>
  );
}
