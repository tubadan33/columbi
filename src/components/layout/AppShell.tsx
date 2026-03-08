import { useCallback, useEffect, useState } from "react";
import { TabBar } from "./TabBar";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";
import { RequestPanel } from "../request/RequestPanel";
import { ResponsePanel } from "../response/ResponsePanel";
import { useRequestStore } from "../../stores/requestStore";
import { useResponseStore } from "../../stores/responseStore";
import { useWorkspaceStore } from "../../stores/workspaceStore";
import { useCollectionStore } from "../../stores/collectionStore";
import { useEnvironmentStore } from "../../stores/environmentStore";
import { sendRequest, addRequestToCollection, getCollection } from "../../lib/tauri";
import { tabToCurl, parseCurl, isCurl } from "../../lib/curl";
import { tabToJson, collectionToJson, parseColumbiJson, isColumbiJson } from "../../lib/sharing";
import { useToastStore } from "../../stores/toastStore";
import { ImportDialog } from "../shared/ImportDialog";
import { ImportTextDialog } from "../shared/ImportTextDialog";
import type { ImportAction } from "../shared/ImportDialog";
import type { ParsedRequest } from "../../lib/curl";
import { homeDir, join } from "@tauri-apps/api/path";
import type { CollectionItem } from "../../types";

export function AppShell() {
  const {
    tabs,
    activeTabId,
    openTab,
    closeTab,
    setActiveTab,
    setMethod,
    setUrl,
    setUrlAndParams,
    setHeaders,
    setBodyType,
    setBody,
    setFormFields,
    setAuth,
    setUseHttps,
    updateTab,
  } = useRequestStore();

  const { responses, loading, errors, setLoading, setResponse, setError } =
    useResponseStore();

  const { isOpen, openWorkspace } = useWorkspaceStore();
  const { fetchCollections } = useCollectionStore();
  const { fetchEnvironments } = useEnvironmentStore();

  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [pendingImport, setPendingImport] = useState<string | null>(null);
  const [importPreference, setImportPreference] = useState<ImportAction | null>(() => {
    const saved = localStorage.getItem("columbi-import-preference");
    return saved as ImportAction | null;
  });

  const addToast = useToastStore((s) => s.addToast);

  // Auto-open workspace on startup
  useEffect(() => {
    if (!isOpen) {
      (async () => {
        try {
          const home = await homeDir();
          const wsPath = await join(home, ".columbi-workspace");
          await openWorkspace(wsPath);
          fetchCollections();
          fetchEnvironments();
        } catch (err) {
          console.error("Failed to open workspace:", err);
        }
      })();
    }
  }, [isOpen, openWorkspace, fetchCollections, fetchEnvironments]);

  const activeTab = tabs.find((t) => t.id === activeTabId);
  const currentResponse = activeTabId ? responses[activeTabId] ?? null : null;
  const currentLoading = activeTabId ? loading[activeTabId] ?? false : false;
  const currentError = activeTabId ? errors[activeTabId] ?? null : null;

  // Open a request from the collection tree into a tab
  const handleOpenRequest = useCallback(
    (
      collectionId: string,
      item: CollectionItem & { item_type: "request" }
    ) => {
      // Check if already open
      const existing = tabs.find(
        (t) => t.collectionId === collectionId && t.requestId === item.id
      );
      if (existing) {
        setActiveTab(existing.id);
        return;
      }

      // Build tab from collection item
      const { openTab: open } = useRequestStore.getState();
      open();
      const allTabs = useRequestStore.getState().tabs;
      const newTab = allTabs[allTabs.length - 1];
      if (!newTab) return;

      updateTab(newTab.id, {
        name: item.name,
        method: item.method,
        url: item.url,
        headers: item.headers.map((h) => ({
          key: h.key,
          value: h.value,
          enabled: h.enabled,
        })),
        bodyType: item.body.type === "none" ? "none" : item.body.type === "json" ? "json" : "raw",
        body:
          item.body.type === "json"
            ? item.body.data
            : item.body.type === "raw"
              ? item.body.data
              : "",
        collectionId,
        requestId: item.id,
        isDirty: false,
      });
    },
    [tabs, setActiveTab, updateTab]
  );

  // Save current tab to a collection
  const handleSaveToCollection = useCallback(
    async (collectionId: string) => {
      if (!activeTab) return;
      const spec = {
        id: activeTab.requestId ?? crypto.randomUUID(),
        name: activeTab.name || "Untitled Request",
        method: activeTab.method,
        url: activeTab.url,
        params: activeTab.params.filter((p) => p.key.trim()).map((p) => ({
          key: p.key,
          value: p.value,
          enabled: p.enabled,
        })),
        headers: activeTab.headers.filter((h) => h.key.trim()).map((h) => ({
          key: h.key,
          value: h.value,
          enabled: h.enabled,
        })),
        body: activeTab.bodyType === "json"
          ? { type: "json" as const, data: activeTab.body }
          : activeTab.bodyType === "raw"
            ? { type: "raw" as const, data: activeTab.body, content_type: "text/plain" }
            : { type: "none" as const },
        auth: { type: "none" as const },
        pre_request_script: undefined,
        post_response_script: undefined,
        description: undefined,
      };
      await addRequestToCollection(collectionId, [], spec);
      await useCollectionStore.getState().refreshCollection(collectionId);
      updateTab(activeTab.id, {
        collectionId,
        requestId: spec.id,
        isDirty: false,
      });
    },
    [activeTab, updateTab]
  );

  const handleSend = useCallback(async () => {
    if (!activeTab || !activeTabId) return;

    setLoading(activeTabId, true);
    try {
      let body: string | undefined;
      let bodyType: string | undefined;
      let formFields:
        | { key: string; value: string; field_type: "text" | "file" }[]
        | undefined;

      if (activeTab.bodyType !== "none") {
        bodyType = activeTab.bodyType;

        if (
          activeTab.bodyType === "form_data" ||
          activeTab.bodyType === "url_encoded"
        ) {
          formFields = activeTab.formFields
            .filter((f) => f.enabled && f.key.trim())
            .map((f) => ({
              key: f.key,
              value: f.value,
              field_type: f.type as "text" | "file",
            }));
        } else {
          body = activeTab.body;
        }
      }

      // Prepend protocol if the URL doesn't already have one
      let finalUrl = activeTab.url;
      if (!/^https?:\/\//.test(finalUrl)) {
        const protocol = activeTab.useHttps ? "https://" : "http://";
        finalUrl = protocol + finalUrl;
      }

      const result = await sendRequest({
        method: activeTab.method,
        url: finalUrl,
        headers: activeTab.headers.filter((h) => h.key.trim()),
        body,
        body_type: bodyType,
        auth:
          activeTab.auth.type !== "none"
            ? {
                type: activeTab.auth.type,
                bearer_token: activeTab.auth.bearer_token,
                basic_username: activeTab.auth.basic_username,
                basic_password: activeTab.auth.basic_password,
                api_key_key: activeTab.auth.api_key_key,
                api_key_value: activeTab.auth.api_key_value,
                api_key_add_to: activeTab.auth.api_key_add_to,
              }
            : undefined,
        form_fields: formFields,
      });
      setResponse(activeTabId, result);
    } catch (err) {
      setError(activeTabId, String(err));
    }
  }, [activeTab, activeTabId, setLoading, setResponse, setError]);

  // Share actions
  const handleCopyAsCurl = useCallback(() => {
    if (!activeTab) return;
    const curl = tabToCurl(activeTab);
    navigator.clipboard.writeText(curl);
    addToast("Copied as cURL");
  }, [activeTab, addToast]);

  const handleCopyAsJson = useCallback(() => {
    if (!activeTab) return;
    const json = tabToJson(activeTab);
    navigator.clipboard.writeText(json);
    addToast("Copied as JSON");
  }, [activeTab, addToast]);

  const handleExportFile = useCallback(() => {
    if (!activeTab) return;
    const json = tabToJson(activeTab);
    navigator.clipboard.writeText(json);
    addToast("JSON copied to clipboard");
  }, [activeTab, addToast]);

  const handleExportCollection = useCallback(async (collectionId: string) => {
    try {
      const collection = await getCollection(collectionId);
      const json = collectionToJson(collection);
      await navigator.clipboard.writeText(json);
      addToast(`Collection "${collection.name}" copied to clipboard`);
    } catch (err) {
      addToast("Failed to export collection");
    }
  }, [addToast]);

  // Import flow
  const applyImport = useCallback(
    (parsed: ParsedRequest, action: ImportAction) => {
      if (action === "new_tab") {
        const { openTab: open } = useRequestStore.getState();
        open();
        const allTabs = useRequestStore.getState().tabs;
        const newTab = allTabs[allTabs.length - 1];
        if (!newTab) return;
        updateTab(newTab.id, {
          method: parsed.method,
          url: parsed.url,
          useHttps: parsed.useHttps,
          headers: parsed.headers,
          bodyType: parsed.bodyType,
          body: parsed.body,
          formFields: parsed.formFields.length > 0 ? parsed.formFields : undefined,
          auth: parsed.auth,
          isDirty: true,
        });
      } else if (activeTabId) {
        updateTab(activeTabId, {
          method: parsed.method,
          url: parsed.url,
          useHttps: parsed.useHttps,
          headers: parsed.headers,
          bodyType: parsed.bodyType,
          body: parsed.body,
          formFields: parsed.formFields.length > 0 ? parsed.formFields : undefined,
          auth: parsed.auth,
          isDirty: true,
        });
      }
    },
    [activeTabId, updateTab]
  );

  const parseImportText = useCallback((text: string): ParsedRequest | null => {
    if (isCurl(text)) {
      return parseCurl(text);
    }
    if (isColumbiJson(text)) {
      const envelope = parseColumbiJson(text);
      if (envelope && envelope.type === "request") {
        const d = envelope.data;
        return {
          method: d.method,
          url: d.url,
          useHttps: d.useHttps,
          headers: d.headers,
          auth: d.auth,
          bodyType: d.bodyType,
          body: d.body,
          formFields: d.formFields,
        };
      }
    }
    return null;
  }, []);

  const handleImportDetected = useCallback(
    (text: string) => {
      if (importPreference) {
        const parsed = parseImportText(text);
        if (parsed) {
          applyImport(parsed, importPreference);
          addToast("Request imported");
        }
      } else {
        setPendingImport(text);
      }
    },
    [importPreference, parseImportText, applyImport, addToast]
  );

  const handleImportConfirm = useCallback(
    (action: ImportAction, remember: boolean) => {
      if (!pendingImport) return;
      const parsed = parseImportText(pendingImport);
      if (parsed) {
        applyImport(parsed, action);
        addToast("Request imported");
      }
      if (remember) {
        setImportPreference(action);
        localStorage.setItem("columbi-import-preference", action);
      }
      setPendingImport(null);
    },
    [pendingImport, parseImportText, applyImport, addToast]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "t") {
        e.preventDefault();
        openTab();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "w") {
        e.preventDefault();
        if (activeTabId) closeTab(activeTabId);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "/") {
        e.preventDefault();
        setSidebarVisible((v) => !v);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        const tab = useRequestStore.getState().tabs.find(
          (t) => t.id === activeTabId
        );
        if (tab?.collectionId) {
          handleSaveToCollection(tab.collectionId);
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [activeTabId, openTab, closeTab, handleSaveToCollection]);

  return (
    <div
      className="flex flex-col h-screen"
      style={{ background: "var(--bg-primary)" }}
    >
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        {sidebarVisible && (
          <div className="w-64 shrink-0 overflow-hidden">
            <Sidebar onOpenRequest={handleOpenRequest} onImport={() => setShowImportDialog(true)} onExportCollection={handleExportCollection} />
          </div>
        )}

        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0">
          <TabBar
            tabs={tabs}
            activeTabId={activeTabId}
            onSelectTab={setActiveTab}
            onCloseTab={closeTab}
            onNewTab={openTab}
          />

          {activeTab ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div
                className="flex-1 min-h-0 border-b"
                style={{ borderColor: "var(--border)" }}
              >
                <RequestPanel
                  tab={activeTab}
                  loading={currentLoading}
                  onMethodChange={(m) => setMethod(activeTab.id, m)}
                  onUrlChange={(u) => setUrl(activeTab.id, u)}
                  onUrlAndParamsChange={(u, p) =>
                    setUrlAndParams(activeTab.id, u, p)
                  }
                  onHeadersChange={(h) => setHeaders(activeTab.id, h)}
                  onBodyTypeChange={(bt) => setBodyType(activeTab.id, bt)}
                  onBodyChange={(b) => setBody(activeTab.id, b)}
                  onFormFieldsChange={(f) => setFormFields(activeTab.id, f)}
                  onAuthChange={(a) => setAuth(activeTab.id, a)}
                  onHttpsChange={(h) => setUseHttps(activeTab.id, h)}
                  onCopyAsCurl={handleCopyAsCurl}
                  onCopyAsJson={handleCopyAsJson}
                  onExportFile={handleExportFile}
                  onImportDetected={handleImportDetected}
                  onSend={handleSend}
                />
              </div>

              <div className="flex-1 min-h-0">
                <ResponsePanel
                  result={currentResponse}
                  loading={currentLoading}
                  error={currentError}
                />
              </div>
            </div>
          ) : (
            <div
              className="flex-1 flex items-center justify-center"
              style={{ color: "var(--text-muted)" }}
            >
              Open a tab to start
            </div>
          )}
        </div>
      </div>

      <StatusBar />

      {pendingImport && (
        <ImportDialog
          onConfirm={(action, remember) => handleImportConfirm(action, remember)}
          onCancel={() => setPendingImport(null)}
        />
      )}

      {showImportDialog && (
        <ImportTextDialog
          onImportText={(text) => {
            setShowImportDialog(false);
            handleImportDetected(text);
          }}
          onClose={() => setShowImportDialog(false)}
        />
      )}
    </div>
  );
}
