import { create } from "zustand";
import type {
  HttpMethod,
  RequestBodyType,
  HeaderEntry,
  QueryParam,
  AuthConfig,
  FormDataField,
  Tab,
} from "../types";

let nextId = 1;
function createTab(): Tab {
  const id = `tab-${nextId++}`;
  return {
    id,
    name: "Untitled Request",
    method: "GET",
    url: "",
    params: [{ key: "", value: "", enabled: true }],
    headers: [{ key: "", value: "", enabled: true }],
    bodyType: "none",
    body: "",
    formFields: [{ key: "", value: "", enabled: true, type: "text" }],
    auth: { type: "none" },
    useHttps: true,
    isDirty: false,
  };
}

interface RequestStore {
  tabs: Tab[];
  activeTabId: string | null;

  openTab: () => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  updateTab: (id: string, updates: Partial<Tab>) => void;
  setMethod: (id: string, method: HttpMethod) => void;
  setUrl: (id: string, url: string) => void;
  setUrlAndParams: (id: string, url: string, params: QueryParam[]) => void;
  setParams: (id: string, params: QueryParam[]) => void;
  setHeaders: (id: string, headers: HeaderEntry[]) => void;
  setBodyType: (id: string, bodyType: RequestBodyType) => void;
  setBody: (id: string, body: string) => void;
  setFormFields: (id: string, fields: FormDataField[]) => void;
  setAuth: (id: string, auth: AuthConfig) => void;
  setUseHttps: (id: string, useHttps: boolean) => void;
}

const initialTab = createTab();

export const useRequestStore = create<RequestStore>((set) => ({
  tabs: [initialTab],
  activeTabId: initialTab.id,

  openTab: () => {
    const tab = createTab();
    set((state) => ({
      tabs: [...state.tabs, tab],
      activeTabId: tab.id,
    }));
  },

  closeTab: (id) =>
    set((state) => {
      const tabs = state.tabs.filter((t) => t.id !== id);
      if (tabs.length === 0) {
        const newTab = createTab();
        return { tabs: [newTab], activeTabId: newTab.id };
      }
      const activeTabId =
        state.activeTabId === id
          ? tabs[
              Math.min(
                state.tabs.findIndex((t) => t.id === id),
                tabs.length - 1
              )
            ]?.id ?? null
          : state.activeTabId;
      return { tabs, activeTabId };
    }),

  setActiveTab: (id) => set({ activeTabId: id }),

  updateTab: (id, updates) =>
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === id ? { ...t, ...updates, isDirty: true } : t
      ),
    })),

  setMethod: (id, method) =>
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === id ? { ...t, method, isDirty: true } : t
      ),
    })),

  setUrl: (id, url) =>
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === id ? { ...t, url, isDirty: true } : t
      ),
    })),

  setUrlAndParams: (id, url, params) =>
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === id ? { ...t, url, params, isDirty: true } : t
      ),
    })),

  setParams: (id, params) =>
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === id ? { ...t, params, isDirty: true } : t
      ),
    })),

  setHeaders: (id, headers) =>
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === id ? { ...t, headers, isDirty: true } : t
      ),
    })),

  setBodyType: (id, bodyType) =>
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === id ? { ...t, bodyType, isDirty: true } : t
      ),
    })),

  setBody: (id, body) =>
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === id ? { ...t, body, isDirty: true } : t
      ),
    })),

  setFormFields: (id, formFields) =>
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === id ? { ...t, formFields, isDirty: true } : t
      ),
    })),

  setAuth: (id, auth) =>
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === id ? { ...t, auth, isDirty: true } : t
      ),
    })),

  setUseHttps: (id, useHttps) =>
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === id ? { ...t, useHttps, isDirty: true } : t
      ),
    })),
}));
