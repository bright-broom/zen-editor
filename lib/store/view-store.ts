import { create } from 'zustand';

type Panel = 'settings' | 'commands' | 'files';

interface ViewState {
  previewOpen: boolean;
  diffOpen: boolean;
  zenMode: boolean;
  panel: Panel | null;
  commandQuery: string;
  togglePreview: () => void;
  toggleDiff: () => void;
  closeDiff: () => void;
  toggleZenMode: () => void;
  openPanel: (panel: Panel, commandQuery?: string) => void;
  closePanel: () => void;
}

export const useViewStore = create<ViewState>((set) => ({
  previewOpen: false,
  diffOpen: false,
  zenMode: false,
  panel: null,
  commandQuery: '',
  togglePreview: () => set((state) => ({ previewOpen: !state.previewOpen, diffOpen: false })),
  toggleDiff: () => set((state) => ({ diffOpen: !state.diffOpen })),
  closeDiff: () => set({ diffOpen: false }),
  toggleZenMode: () => set((state) => ({ zenMode: !state.zenMode, previewOpen: false })),
  openPanel: (panel, commandQuery = '') => set({ panel, commandQuery }),
  closePanel: () => set({ panel: null }),
}));
