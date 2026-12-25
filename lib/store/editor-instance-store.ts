import { create } from 'zustand';
import type { TextEditor } from '@/lib/editor/text-editor';
import { useSplitViewStore } from '@/lib/store/split-view-store';

interface EditorStatus {
  line: number;
  column: number;
  lineCount: number;
  charCount: number;
  selectedCount: number;
}

interface EditorInstanceStore {
  editors: Record<string, TextEditor>;
  status: EditorStatus;
  registerEditor: (paneId: string, editor: TextEditor) => () => void;
  setStatus: (status: EditorStatus) => void;
}

export const useEditorInstanceStore = create<EditorInstanceStore>((set) => ({
  editors: {},
  status: { line: 1, column: 1, lineCount: 1, charCount: 0, selectedCount: 0 },

  registerEditor: (paneId, editor) => {
    set((state) => ({ editors: { ...state.editors, [paneId]: editor } }));
    return () =>
      set((state) => {
        if (state.editors[paneId] !== editor) return state;
        const { [paneId]: _removed, ...editors } = state.editors;
        return { editors };
      });
  },

  setStatus: (status) => set({ status }),
}));

export const getActiveEditor = (): TextEditor | undefined =>
  useEditorInstanceStore.getState().editors[useSplitViewStore.getState().activePaneId];

export const useActiveEditor = (): TextEditor | undefined => {
  const activePaneId = useSplitViewStore((state) => state.activePaneId);
  return useEditorInstanceStore((state) => state.editors[activePaneId]);
};
