import { create } from 'zustand';

interface ViewState {
  previewOpen: boolean;
  diffOpen: boolean;
  togglePreview: () => void;
  toggleDiff: () => void;
  closeDiff: () => void;
}

export const useViewStore = create<ViewState>((set) => ({
  previewOpen: false,
  diffOpen: false,
  togglePreview: () => set((state) => ({ previewOpen: !state.previewOpen })),
  toggleDiff: () => set((state) => ({ diffOpen: !state.diffOpen })),
  closeDiff: () => set({ diffOpen: false }),
}));
