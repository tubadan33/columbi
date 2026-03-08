# Sharing & Import Design

## Goal

Allow users to share requests and collections, and import them from clipboard or file.

## Export/Share

Three export actions, available from request toolbar and collection tree context menu:

### Copy as cURL
Generates a `curl` command from the current request (method, URL, headers, auth, body). Copies to clipboard with toast confirmation.

### Copy as JSON
Serializes the request as a Columbi JSON envelope:
```json
{
  "columbi_version": "1",
  "type": "request",
  "data": { /* Tab fields: method, url, params, headers, bodyType, body, formFields, auth */ }
}
```

### Export to file
Saves Columbi JSON to a `.columbi.json` file via save dialog. Works for both individual requests and entire collections:
```json
{
  "columbi_version": "1",
  "type": "collection",
  "data": { /* Collection fields */ }
}
```

## Import

### Smart paste (URL bar)
When pasting into the URL bar, detect:
- cURL commands (`curl ...`) — parse and populate all fields
- Columbi JSON (`{"columbi_version":...}`) — deserialize and load

On detection, show confirmation dialog before importing.

### Import button (sidebar)
Dedicated import action: pick a `.columbi.json` file or paste text (cURL/JSON). Collections import into the collection tree; requests open as tabs.

### Import behavior dialog
When importing a request:
- "Open in new tab" / "Replace current tab"
- Checkbox: "Always do this" (persisted in workspace config)

## Architecture

### New frontend files
- `src/lib/curl.ts` — cURL generation and parsing
- `src/lib/sharing.ts` — Columbi JSON serialize/deserialize, import orchestration
- `src/components/shared/ImportDialog.tsx` — import confirmation modal
- `src/components/shared/Toast.tsx` — toast notification component

### Modified files
- `src/components/request/UrlBar.tsx` — paste detection
- `src/components/layout/AppShell.tsx` — share button, import wiring
- `src/stores/requestStore.ts` — import-to-tab action
- `src/stores/workspaceStore.ts` — persist import preference

### No Rust changes needed
All sharing logic is frontend string manipulation plus existing collection save commands.

## Scope boundaries
- No cloud sharing or link generation
- No Postman collection import (future work)
- File association (double-click `.columbi.json` to open) deferred
