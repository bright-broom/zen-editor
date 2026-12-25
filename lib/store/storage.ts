import { createJSONStorage, type StateStorage } from 'zustand/middleware';

const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      const item = localStorage.getItem(name);
      if (item !== null) JSON.parse(item);
      return item;
    } catch (error) {
      console.warn('[Storage] Ignored unreadable item:', name, error);
      return null;
    }
  },

  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value);
    } catch (error) {
      console.warn('[Storage] Failed to save item:', name, error);
    }
  },

  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch (error) {
      console.warn('[Storage] Failed to remove item:', name, error);
    }
  },
};

export const createSafeStorage = () => createJSONStorage(() => safeStorage);
