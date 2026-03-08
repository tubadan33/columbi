import { create } from "zustand";
import type { Environment } from "../types";
import * as api from "../lib/tauri";

interface EnvironmentStore {
  environments: Environment[];
  activeEnvironmentId: string | null;
  loading: boolean;

  fetchEnvironments: () => Promise<void>;
  createEnvironment: (name: string) => Promise<void>;
  saveEnvironment: (env: Environment) => Promise<void>;
  deleteEnvironment: (id: string) => Promise<void>;
  setActiveEnvironment: (id: string | null) => Promise<void>;
}

export const useEnvironmentStore = create<EnvironmentStore>((set, get) => ({
  environments: [],
  activeEnvironmentId: null,
  loading: false,

  fetchEnvironments: async () => {
    set({ loading: true });
    try {
      const environments = await api.listEnvironments();
      set({ environments, loading: false });
    } catch (err) {
      console.error("Failed to fetch environments:", err);
      set({ loading: false });
    }
  },

  createEnvironment: async (name) => {
    await api.createEnvironment(name);
    await get().fetchEnvironments();
  },

  saveEnvironment: async (env) => {
    await api.saveEnvironment(env);
    await get().fetchEnvironments();
  },

  deleteEnvironment: async (id) => {
    await api.deleteEnvironment(id);
    const { activeEnvironmentId } = get();
    if (activeEnvironmentId === id) {
      set({ activeEnvironmentId: null });
      await api.setActiveEnvironment(null);
    }
    await get().fetchEnvironments();
  },

  setActiveEnvironment: async (id) => {
    set({ activeEnvironmentId: id });
    await api.setActiveEnvironment(id);
  },
}));
