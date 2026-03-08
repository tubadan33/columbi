# Sharing & Import Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Let users share requests via cURL/JSON clipboard copy and `.columbi.json` file export, and import them via smart paste, file picker, or text paste.

**Architecture:** All sharing logic lives in the frontend as pure utility functions (`src/lib/curl.ts`, `src/lib/sharing.ts`). UI additions: a share dropdown on the URL bar, an import button in the sidebar, a toast component for feedback, and an import confirmation dialog. No Rust backend changes needed.

**Tech Stack:** React 19, Zustand 5, TypeScript, Tauri clipboard/dialog APIs.

---

### Task 1: Toast notification component

**Files:**
- Create: `src/components/shared/Toast.tsx`
- Create: `src/stores/toastStore.ts`

**Step 1: Create toast store**

```typescript
// src/stores/toastStore.ts
import { create } from "zustand";

interface Toast {
  id: string;
  message: string;
}

interface ToastStore {
  toasts: Toast[];
  addToast: (message: string) => void;
  removeToast: (id: string) => void;
}

let toastId = 0;

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (message) => {
    const id = `toast-${toastId++}`;
    set((state) => ({ toasts: [...state.toasts, { id, message }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 3000);
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
```

**Step 2: Create toast component**

```tsx
// src/components/shared/Toast.tsx
import { useToastStore } from "../../stores/toastStore";

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 flex flex-col gap-2 z-50">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="px-4 py-2 rounded-lg text-sm shadow-lg animate-fade-in"
          style={{
            background: "var(--bg-surface)",
            color: "var(--text-primary)",
            border: "1px solid var(--border)",
          }}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
```

**Step 3: Add ToastContainer to App.tsx**

Modify `src/App.tsx` — add `<ToastContainer />` as a sibling to `<AppShell />`.

**Step 4: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: No errors.

**Step 5: Commit**

```bash
git add src/components/shared/Toast.tsx src/stores/toastStore.ts src/App.tsx
git commit -m "feat: add toast notification component"
```

---

### Task 2: cURL generation utility

**Files:**
- Create: `src/lib/curl.ts`

**Step 1: Implement `tabToCurl`**

```typescript
// src/lib/curl.ts
import type { Tab } from "../types";

export function tabToCurl(tab: Tab): string {
  const protocol = tab.useHttps ? "https://" : "http://";
  const fullUrl = tab.url.match(/^https?:\/\//) ? tab.url : protocol + tab.url;

  const parts: string[] = ["curl"];

  // Method (omit for GET since it's the default)
  if (tab.method !== "GET") {
    parts.push(`-X ${tab.method}`);
  }

  // URL (quote it)
  parts.push(`'${fullUrl}'`);

  // Headers
  for (const h of tab.headers) {
    if (h.enabled && h.key.trim()) {
      parts.push(`-H '${h.key}: ${h.value}'`);
    }
  }

  // Auth
  if (tab.auth.type === "bearer" && tab.auth.bearer_token) {
    parts.push(`-H 'Authorization: Bearer ${tab.auth.bearer_token}'`);
  } else if (tab.auth.type === "basic" && tab.auth.basic_username) {
    parts.push(`-u '${tab.auth.basic_username}:${tab.auth.basic_password ?? ""}'`);
  } else if (tab.auth.type === "api_key" && tab.auth.api_key_key) {
    if (tab.auth.api_key_add_to === "query_param") {
      // Already in the URL params, no extra flag needed
    } else {
      parts.push(`-H '${tab.auth.api_key_key}: ${tab.auth.api_key_value ?? ""}'`);
    }
  }

  // Body
  if (tab.bodyType === "json" && tab.body.trim()) {
    parts.push(`-H 'Content-Type: application/json'`);
    parts.push(`-d '${tab.body}'`);
  } else if (tab.bodyType === "raw" && tab.body.trim()) {
    parts.push(`-d '${tab.body}'`);
  } else if (tab.bodyType === "graphql" && tab.body.trim()) {
    parts.push(`-H 'Content-Type: application/json'`);
    parts.push(`-d '${tab.body}'`);
  } else if (tab.bodyType === "form_data") {
    for (const f of tab.formFields) {
      if (f.enabled && f.key.trim()) {
        if (f.type === "file") {
          parts.push(`-F '${f.key}=@${f.value}'`);
        } else {
          parts.push(`-F '${f.key}=${f.value}'`);
        }
      }
    }
  } else if (tab.bodyType === "url_encoded") {
    for (const f of tab.formFields) {
      if (f.enabled && f.key.trim()) {
        parts.push(`--data-urlencode '${f.key}=${f.value}'`);
      }
    }
  }

  return parts.join(" \\\n  ");
}
```

**Step 2: Verify it compiles**

Run: `npx tsc --noEmit`

**Step 3: Commit**

```bash
git add src/lib/curl.ts
git commit -m "feat: add cURL generation from tab state"
```

---

### Task 3: cURL parsing utility

**Files:**
- Modify: `src/lib/curl.ts`

**Step 1: Implement `parseCurl`**

Add to `src/lib/curl.ts`:

```typescript
import type { Tab, HttpMethod, HeaderEntry, AuthConfig, FormDataField, RequestBodyType } from "../types";

interface ParsedRequest {
  method: HttpMethod;
  url: string;
  useHttps: boolean;
  headers: HeaderEntry[];
  auth: AuthConfig;
  bodyType: RequestBodyType;
  body: string;
  formFields: FormDataField[];
}

export function parseCurl(input: string): ParsedRequest | null {
  // Normalize: remove line continuations, collapse whitespace
  const normalized = input.replace(/\\\n/g, " ").replace(/\s+/g, " ").trim();

  if (!normalized.startsWith("curl ")) return null;

  let method: HttpMethod = "GET";
  let url = "";
  let useHttps = true;
  const headers: HeaderEntry[] = [];
  let auth: AuthConfig = { type: "none" };
  let bodyType: RequestBodyType = "none";
  let body = "";
  const formFields: FormDataField[] = [];

  // Tokenize respecting quotes
  const tokens = tokenize(normalized);

  let i = 1; // skip "curl"
  while (i < tokens.length) {
    const token = tokens[i];

    if (token === "-X" || token === "--request") {
      i++;
      const m = tokens[i]?.toUpperCase();
      if (m && ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"].includes(m)) {
        method = m as HttpMethod;
      }
    } else if (token === "-H" || token === "--header") {
      i++;
      const headerStr = tokens[i] ?? "";
      const colonIdx = headerStr.indexOf(":");
      if (colonIdx > 0) {
        const key = headerStr.slice(0, colonIdx).trim();
        const value = headerStr.slice(colonIdx + 1).trim();

        // Check for auth headers
        if (key.toLowerCase() === "authorization") {
          if (value.toLowerCase().startsWith("bearer ")) {
            auth = { type: "bearer", bearer_token: value.slice(7) };
          } else if (value.toLowerCase().startsWith("basic ")) {
            try {
              const decoded = atob(value.slice(6));
              const [username, ...rest] = decoded.split(":");
              auth = { type: "basic", basic_username: username, basic_password: rest.join(":") };
            } catch {
              headers.push({ key, value, enabled: true });
            }
          } else {
            headers.push({ key, value, enabled: true });
          }
        } else if (key.toLowerCase() !== "content-type") {
          // Skip content-type, we infer it from body type
          headers.push({ key, value, enabled: true });
        }
      }
    } else if (token === "-u" || token === "--user") {
      i++;
      const userPass = tokens[i] ?? "";
      const [username, ...rest] = userPass.split(":");
      auth = { type: "basic", basic_username: username, basic_password: rest.join(":") };
    } else if (token === "-d" || token === "--data" || token === "--data-raw") {
      i++;
      body = tokens[i] ?? "";
      // Try to detect if JSON
      try {
        JSON.parse(body);
        bodyType = "json";
      } catch {
        bodyType = "raw";
      }
      if (method === "GET") method = "POST";
    } else if (token === "--data-urlencode") {
      i++;
      bodyType = "url_encoded";
      const field = tokens[i] ?? "";
      const eqIdx = field.indexOf("=");
      if (eqIdx > 0) {
        formFields.push({
          key: field.slice(0, eqIdx),
          value: field.slice(eqIdx + 1),
          enabled: true,
          type: "text",
        });
      }
      if (method === "GET") method = "POST";
    } else if (token === "-F" || token === "--form") {
      i++;
      bodyType = "form_data";
      const field = tokens[i] ?? "";
      const eqIdx = field.indexOf("=");
      if (eqIdx > 0) {
        const key = field.slice(0, eqIdx);
        const value = field.slice(eqIdx + 1);
        formFields.push({
          key,
          value: value.startsWith("@") ? value.slice(1) : value,
          enabled: true,
          type: value.startsWith("@") ? "file" : "text",
        });
      }
      if (method === "GET") method = "POST";
    } else if (!token.startsWith("-")) {
      // Positional arg = URL
      url = token;
      useHttps = url.startsWith("https://") || !url.startsWith("http://");
    }

    i++;
  }

  if (!url) return null;

  // Add empty row at end for editor UX
  headers.push({ key: "", value: "", enabled: true });
  if (formFields.length > 0) {
    formFields.push({ key: "", value: "", enabled: true, type: "text" });
  }

  return { method, url, useHttps, headers, auth, bodyType, body, formFields };
}

function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < input.length) {
    // Skip whitespace
    while (i < input.length && input[i] === " ") i++;
    if (i >= input.length) break;

    if (input[i] === "'" || input[i] === '"') {
      const quote = input[i];
      i++;
      let token = "";
      while (i < input.length && input[i] !== quote) {
        token += input[i];
        i++;
      }
      i++; // skip closing quote
      tokens.push(token);
    } else {
      let token = "";
      while (i < input.length && input[i] !== " ") {
        token += input[i];
        i++;
      }
      tokens.push(token);
    }
  }
  return tokens;
}

export function isCurl(text: string): boolean {
  return text.trimStart().startsWith("curl ");
}
```

**Step 2: Verify it compiles**

Run: `npx tsc --noEmit`

**Step 3: Commit**

```bash
git add src/lib/curl.ts
git commit -m "feat: add cURL parsing utility"
```

---

### Task 4: Columbi JSON sharing format

**Files:**
- Create: `src/lib/sharing.ts`

**Step 1: Implement serialize/deserialize**

```typescript
// src/lib/sharing.ts
import type { Tab, Collection } from "../types";

interface ColumbiRequestEnvelope {
  columbi_version: "1";
  type: "request";
  data: {
    method: Tab["method"];
    url: string;
    useHttps: boolean;
    params: Tab["params"];
    headers: Tab["headers"];
    bodyType: Tab["bodyType"];
    body: string;
    formFields: Tab["formFields"];
    auth: Tab["auth"];
  };
}

interface ColumbiCollectionEnvelope {
  columbi_version: "1";
  type: "collection";
  data: Collection;
}

type ColumbiEnvelope = ColumbiRequestEnvelope | ColumbiCollectionEnvelope;

export function tabToJson(tab: Tab): string {
  const envelope: ColumbiRequestEnvelope = {
    columbi_version: "1",
    type: "request",
    data: {
      method: tab.method,
      url: tab.url,
      useHttps: tab.useHttps,
      params: tab.params.filter((p) => p.key.trim()),
      headers: tab.headers.filter((h) => h.key.trim()),
      bodyType: tab.bodyType,
      body: tab.body,
      formFields: tab.formFields.filter((f) => f.key.trim()),
      auth: tab.auth,
    },
  };
  return JSON.stringify(envelope, null, 2);
}

export function collectionToJson(collection: Collection): string {
  const envelope: ColumbiCollectionEnvelope = {
    columbi_version: "1",
    type: "collection",
    data: collection,
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseColumbiJson(text: string): ColumbiEnvelope | null {
  try {
    const parsed = JSON.parse(text);
    if (parsed?.columbi_version === "1" && (parsed.type === "request" || parsed.type === "collection")) {
      return parsed as ColumbiEnvelope;
    }
    return null;
  } catch {
    return null;
  }
}

export function isColumbiJson(text: string): boolean {
  return text.trimStart().startsWith("{") && text.includes('"columbi_version"');
}
```

**Step 2: Verify it compiles**

Run: `npx tsc --noEmit`

**Step 3: Commit**

```bash
git add src/lib/sharing.ts
git commit -m "feat: add Columbi JSON sharing format"
```

---

### Task 5: Import confirmation dialog

**Files:**
- Create: `src/components/shared/ImportDialog.tsx`

**Step 1: Create the dialog component**

```tsx
// src/components/shared/ImportDialog.tsx
import { useState } from "react";

export type ImportAction = "new_tab" | "replace_current";

interface Props {
  onConfirm: (action: ImportAction, remember: boolean) => void;
  onCancel: () => void;
}

export function ImportDialog({ onConfirm, onCancel }: Props) {
  const [remember, setRemember] = useState(false);

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-40"
      style={{ background: "rgba(0,0,0,0.5)" }}
    >
      <div
        className="rounded-lg p-5 w-80 shadow-xl"
        style={{
          background: "var(--bg-primary)",
          border: "1px solid var(--border)",
        }}
      >
        <h3
          className="text-sm font-semibold mb-3"
          style={{ color: "var(--text-primary)" }}
        >
          Import Request
        </h3>
        <p
          className="text-xs mb-4"
          style={{ color: "var(--text-secondary)" }}
        >
          Where should this request be opened?
        </p>

        <div className="flex flex-col gap-2 mb-4">
          <button
            onClick={() => onConfirm("new_tab", remember)}
            className="px-3 py-2 rounded text-xs cursor-pointer border-none text-left"
            style={{
              background: "var(--bg-surface)",
              color: "var(--text-primary)",
            }}
          >
            Open in new tab
          </button>
          <button
            onClick={() => onConfirm("replace_current", remember)}
            className="px-3 py-2 rounded text-xs cursor-pointer border-none text-left"
            style={{
              background: "var(--bg-surface)",
              color: "var(--text-primary)",
            }}
          >
            Replace current tab
          </button>
        </div>

        <div className="flex items-center justify-between">
          <label
            className="flex items-center gap-2 text-xs cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Always do this
          </label>
          <button
            onClick={onCancel}
            className="px-3 py-1 rounded text-xs cursor-pointer border-none"
            style={{
              background: "transparent",
              color: "var(--text-muted)",
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
```

**Step 2: Verify it compiles**

Run: `npx tsc --noEmit`

**Step 3: Commit**

```bash
git add src/components/shared/ImportDialog.tsx
git commit -m "feat: add import confirmation dialog"
```

---

### Task 6: Share dropdown button

**Files:**
- Create: `src/components/request/ShareButton.tsx`
- Modify: `src/components/request/UrlBar.tsx`

**Step 1: Create ShareButton component**

```tsx
// src/components/request/ShareButton.tsx
import { useState, useRef, useEffect } from "react";

interface Props {
  onCopyAsCurl: () => void;
  onCopyAsJson: () => void;
  onExportFile: () => void;
}

export function ShareButton({ onCopyAsCurl, onCopyAsJson, onExportFile }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="h-10 px-3 text-xs cursor-pointer border border-[var(--border)] border-l-0 transition-colors"
        style={{
          background: "var(--bg-surface)",
          color: "var(--text-secondary)",
        }}
        title="Share request"
      >
        Share
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-1 rounded-lg shadow-xl py-1 z-30 min-w-[160px]"
          style={{
            background: "var(--bg-primary)",
            border: "1px solid var(--border)",
          }}
        >
          <button
            onClick={() => { onCopyAsCurl(); setOpen(false); }}
            className="w-full px-3 py-2 text-xs text-left cursor-pointer border-none hover:bg-[var(--bg-hover)]"
            style={{ background: "transparent", color: "var(--text-primary)" }}
          >
            Copy as cURL
          </button>
          <button
            onClick={() => { onCopyAsJson(); setOpen(false); }}
            className="w-full px-3 py-2 text-xs text-left cursor-pointer border-none hover:bg-[var(--bg-hover)]"
            style={{ background: "transparent", color: "var(--text-primary)" }}
          >
            Copy as JSON
          </button>
          <div style={{ borderTop: "1px solid var(--border)", margin: "2px 0" }} />
          <button
            onClick={() => { onExportFile(); setOpen(false); }}
            className="w-full px-3 py-2 text-xs text-left cursor-pointer border-none hover:bg-[var(--bg-hover)]"
            style={{ background: "transparent", color: "var(--text-primary)" }}
          >
            Export to file...
          </button>
        </div>
      )}
    </div>
  );
}
```

**Step 2: Add ShareButton to UrlBar**

Modify `src/components/request/UrlBar.tsx`:
- Add `onShare` prop group: `onCopyAsCurl`, `onCopyAsJson`, `onExportFile`
- Insert `<ShareButton>` between the URL input container and the Send button

**Step 3: Wire share props through RequestPanel**

Modify `src/components/request/RequestPanel.tsx`:
- Add share callback props, pass through to UrlBar

**Step 4: Verify it compiles**

Run: `npx tsc --noEmit`

**Step 5: Commit**

```bash
git add src/components/request/ShareButton.tsx src/components/request/UrlBar.tsx src/components/request/RequestPanel.tsx
git commit -m "feat: add share dropdown button to URL bar"
```

---

### Task 7: Wire share actions in AppShell

**Files:**
- Modify: `src/components/layout/AppShell.tsx`

**Step 1: Implement share handlers**

In `AppShell.tsx`, add three callbacks:
- `handleCopyAsCurl`: calls `tabToCurl(activeTab)`, writes to clipboard via `navigator.clipboard.writeText()`, shows toast "Copied as cURL"
- `handleCopyAsJson`: calls `tabToJson(activeTab)`, writes to clipboard, shows toast "Copied as JSON"
- `handleExportFile`: calls `tabToJson(activeTab)`, opens Tauri save dialog (use `@tauri-apps/plugin-dialog`'s `save()`) with filter `*.columbi.json`, writes file via Tauri FS API

Pass these three handlers down through `RequestPanel` to `UrlBar` to `ShareButton`.

**Step 2: Verify it compiles**

Run: `npx tsc --noEmit`

**Step 3: Commit**

```bash
git add src/components/layout/AppShell.tsx
git commit -m "feat: wire share actions (copy cURL, copy JSON, export file)"
```

---

### Task 8: Smart paste in URL bar

**Files:**
- Modify: `src/components/request/UrlBar.tsx`
- Modify: `src/components/layout/AppShell.tsx`

**Step 1: Add paste detection to UrlBar**

In `UrlBar.tsx`:
- Add `onImportDetected: (text: string) => void` prop
- Add `onPaste` handler on the URL input: read `e.clipboardData.getData("text")`, check `isCurl(text)` or `isColumbiJson(text)`. If detected, call `e.preventDefault()` and `onImportDetected(text)`. Otherwise let the default paste happen.

**Step 2: Wire import detection in AppShell**

In `AppShell.tsx`:
- Add `pendingImport` state: `string | null`
- Add `importPreference` state: `ImportAction | null` (loaded from localStorage)
- When `onImportDetected` fires:
  - If `importPreference` is set, import directly using that preference
  - Otherwise, set `pendingImport` to show the ImportDialog
- Render `<ImportDialog>` when `pendingImport` is set
- On confirm: parse the text (cURL or JSON), apply to new tab or current tab, clear `pendingImport`. If "remember" checked, save to localStorage.
- Add `importToTab` helper that takes parsed data and applies it to a tab via `updateTab` or `openTab` + `updateTab`.

**Step 3: Verify it compiles**

Run: `npx tsc --noEmit`

**Step 4: Commit**

```bash
git add src/components/request/UrlBar.tsx src/components/layout/AppShell.tsx
git commit -m "feat: smart paste detection for cURL and Columbi JSON in URL bar"
```

---

### Task 9: Import button in sidebar

**Files:**
- Modify: `src/components/layout/Sidebar.tsx`
- Create: `src/components/shared/ImportTextDialog.tsx`

**Step 1: Create ImportTextDialog**

A modal with a textarea for pasting cURL/JSON, plus a "Choose file..." button that opens the Tauri file dialog for `.columbi.json` files.

```tsx
// src/components/shared/ImportTextDialog.tsx
interface Props {
  onImportText: (text: string) => void;
  onImportFile: (path: string) => void;
  onClose: () => void;
}
```

The dialog has:
- A textarea for pasting text
- An "Import" button that calls `onImportText` with the textarea content
- A "Choose file..." button that calls Tauri's `open()` dialog filtered to `*.columbi.json`, then reads the file and calls `onImportFile`

**Step 2: Add Import button to Sidebar**

Add an "Import" button in the sidebar header area (next to the tab buttons). On click, show the ImportTextDialog.

**Step 3: Wire in AppShell**

Add `onImportText` and `onImportFile` props flowing from AppShell through Sidebar. These handlers parse the input and either:
- If it's a request: trigger the import-to-tab flow (with dialog or preference)
- If it's a collection: save it via the existing `createCollection`/`saveCollection` Tauri commands and refresh the collection list

**Step 4: Verify it compiles**

Run: `npx tsc --noEmit`

**Step 5: Commit**

```bash
git add src/components/shared/ImportTextDialog.tsx src/components/layout/Sidebar.tsx src/components/layout/AppShell.tsx
git commit -m "feat: add import button to sidebar with text paste and file picker"
```

---

### Task 10: Collection export from sidebar

**Files:**
- Modify: `src/components/collections/CollectionTree.tsx`
- Modify: `src/components/layout/AppShell.tsx`

**Step 1: Add export action to collection items**

In CollectionTree, add an "Export" button/option on each collection. On click, call a new `onExportCollection` prop with the collection ID.

**Step 2: Wire in AppShell**

In AppShell, implement `handleExportCollection`:
- Fetch the full collection via `getCollection(id)`
- Call `collectionToJson(collection)`
- Open Tauri save dialog with default filename `<collection-name>.columbi.json`
- Write the file
- Show toast "Collection exported"

**Step 3: Verify it compiles**

Run: `npx tsc --noEmit`

**Step 4: Commit**

```bash
git add src/components/collections/CollectionTree.tsx src/components/layout/AppShell.tsx
git commit -m "feat: add collection export to file"
```

---

### Task 11: Final integration test

**Step 1: Manual testing checklist**

Run `pnpm tauri dev` and verify:
1. Share dropdown appears next to Send button
2. "Copy as cURL" copies valid curl command to clipboard
3. "Copy as JSON" copies Columbi JSON envelope to clipboard
4. "Export to file" opens save dialog and writes `.columbi.json`
5. Pasting a cURL command into URL bar triggers import dialog
6. Pasting Columbi JSON into URL bar triggers import dialog
7. Import dialog "Open in new tab" creates a new tab with all fields populated
8. Import dialog "Replace current tab" populates current tab
9. "Always do this" checkbox persists the choice
10. Sidebar "Import" button opens text/file import dialog
11. Importing a collection file adds it to the collection tree
12. Exporting a collection from the tree saves a valid `.columbi.json`
13. Toast notifications appear and auto-dismiss

**Step 2: Fix any issues found**

**Step 3: Final commit**

```bash
git commit -m "feat: sharing and import - integration complete"
```
