import { create } from "zustand";
import type { WorkspaceConfig } from "../types";
import * as api from "../lib/tauri";

interface WorkspaceStore {
  config: WorkspaceConfig | null;
  path: string | null;
  isOpen: boolean;

  openWorkspace: (path: string) => Promise<void>;
  refreshConfig: () => Promise<void>;
}

export const useWorkspaceStore = create<WorkspaceStore>((set) => ({
  config: null,
  path: null,
  isOpen: false,

  openWorkspace: async (path) => {
    const config = await api.openWorkspace(path);
    set({ config, path, isOpen: true });
  },

  refreshConfig: async () => {
    const config = await api.getWorkspaceConfig();
    set({ config });
  },
}));
