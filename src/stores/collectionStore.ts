import { create } from "zustand";
import type { CollectionSummary, Collection } from "../types";
import * as api from "../lib/tauri";

interface CollectionStore {
  summaries: CollectionSummary[];
  expandedCollections: Record<string, Collection>;
  loading: boolean;

  fetchCollections: () => Promise<void>;
  expandCollection: (id: string) => Promise<void>;
  collapseCollection: (id: string) => void;
  createCollection: (name: string) => Promise<void>;
  deleteCollection: (id: string) => Promise<void>;
  addFolder: (
    collectionId: string,
    parentPath: string[],
    name: string
  ) => Promise<void>;
  deleteItem: (collectionId: string, itemId: string) => Promise<void>;
  refreshCollection: (id: string) => Promise<void>;
}

export const useCollectionStore = create<CollectionStore>((set, get) => ({
  summaries: [],
  expandedCollections: {},
  loading: false,

  fetchCollections: async () => {
    set({ loading: true });
    try {
      const summaries = await api.listCollections();
      set({ summaries, loading: false });
    } catch (err) {
      console.error("Failed to fetch collections:", err);
      set({ loading: false });
    }
  },

  expandCollection: async (id) => {
    try {
      const collection = await api.getCollection(id);
      set((state) => ({
        expandedCollections: {
          ...state.expandedCollections,
          [id]: collection,
        },
      }));
    } catch (err) {
      console.error("Failed to expand collection:", err);
    }
  },

  collapseCollection: (id) => {
    set((state) => {
      const { [id]: _, ...rest } = state.expandedCollections;
      return { expandedCollections: rest };
    });
  },

  createCollection: async (name) => {
    await api.createCollection(name);
    await get().fetchCollections();
  },

  deleteCollection: async (id) => {
    await api.deleteCollection(id);
    set((state) => {
      const { [id]: _, ...rest } = state.expandedCollections;
      return { expandedCollections: rest };
    });
    await get().fetchCollections();
  },

  addFolder: async (collectionId, parentPath, name) => {
    await api.addFolderToCollection(collectionId, parentPath, name);
    await get().refreshCollection(collectionId);
  },

  deleteItem: async (collectionId, itemId) => {
    await api.deleteCollectionItem(collectionId, itemId);
    await get().refreshCollection(collectionId);
  },

  refreshCollection: async (id) => {
    const collection = await api.getCollection(id);
    set((state) => ({
      expandedCollections: {
        ...state.expandedCollections,
        [id]: collection,
      },
    }));
    await get().fetchCollections();
  },
}));
