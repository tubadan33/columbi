import { create } from "zustand";
import type { ExecutionResult } from "../types";

interface ResponseStore {
  responses: Record<string, ExecutionResult | null>;
  loading: Record<string, boolean>;
  errors: Record<string, string | null>;

  setLoading: (tabId: string, loading: boolean) => void;
  setResponse: (tabId: string, result: ExecutionResult) => void;
  setError: (tabId: string, error: string) => void;
  clearResponse: (tabId: string) => void;
}

export const useResponseStore = create<ResponseStore>((set) => ({
  responses: {},
  loading: {},
  errors: {},

  setLoading: (tabId, loading) =>
    set((state) => ({
      loading: { ...state.loading, [tabId]: loading },
      errors: loading ? { ...state.errors, [tabId]: null } : state.errors,
    })),

  setResponse: (tabId, result) =>
    set((state) => ({
      responses: { ...state.responses, [tabId]: result },
      loading: { ...state.loading, [tabId]: false },
      errors: { ...state.errors, [tabId]: null },
    })),

  setError: (tabId, error) =>
    set((state) => ({
      loading: { ...state.loading, [tabId]: false },
      errors: { ...state.errors, [tabId]: error },
    })),

  clearResponse: (tabId) =>
    set((state) => ({
      responses: { ...state.responses, [tabId]: null },
      errors: { ...state.errors, [tabId]: null },
    })),
}));
