import { create } from 'zustand';
import { useSplitViewStore } from '@/lib/store/split-view-store';
import type { FileEncoding, LineEnding } from '@/lib/utils/editor/encoding';

export interface FileData {
  id: string;
  name: string;
  content: string;
  lastModified: number;
  revision: number;
  isDirty: boolean;
  originalContent: string;
  encoding?: FileEncoding;
  lineEnding?: LineEnding;
  savedEncoding?: FileEncoding;
  savedLineEnding?: LineEnding;
  diskModified?: number;
}

export type NewFile = Pick<FileData, 'name' | 'content' | 'lastModified'> &
  Partial<Pick<FileData, 'encoding' | 'lineEnding' | 'diskModified'>>;

interface SavedState {
  content: string;
  name?: string;
  diskModified?: number;
}

interface FileStore {
  files: FileData[];
  activeFileId: string | null;
  isHydrated: boolean;
  hydrate: (files: FileData[], activeFileId: string | null) => void;
  addFile: (file: NewFile) => string;
  updateFile: (id: string, content: string) => void;
  flushUpdates: () => void;
  removeFile: (id: string) => void;
  setActiveFileId: (id: string) => void;
  getActiveFile: () => FileData | undefined;
  markAsSaved: (id: string, saved: SavedState) => void;
  setFileFormat: (id: string, format: { encoding?: FileEncoding; lineEnding?: LineEnding }) => void;
  reloadFile: (id: string, file: NewFile) => void;
  renameFile: (id: string, name: string) => void;
  reorderFiles: (fromIndex: number, toIndex: number) => void;
}

const withDirtyState = (file: FileData): FileData => ({
  ...file,
  isDirty:
    file.content !== file.originalContent ||
    file.encoding !== file.savedEncoding ||
    file.lineEnding !== file.savedLineEnding,
});

const createId = (): string =>
  crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

const showInActivePane = (fileId: string | null): void => {
  const { activePaneId, setPaneFile } = useSplitViewStore.getState();
  setPaneFile(activePaneId, fileId);
};

let pendingUpdates = new Map<string, string>();
let updateFrame: number | null = null;

export const useFileStore = create<FileStore>()((set, get) => {
  const updateOne = (id: string, update: (file: FileData) => FileData) =>
    set((state) => ({ files: state.files.map((file) => (file.id === id ? update(file) : file)) }));

  return {
    files: [],
    activeFileId: null,
    isHydrated: false,

    hydrate: (files, activeFileId) => {
      const active = files.find((file) => file.id === activeFileId) ?? files[0];
      showInActivePane(active?.id ?? null);
      set({ files, activeFileId: active?.id ?? null, isHydrated: true });
    },

    addFile: (file) => {
      const added: FileData = {
        ...file,
        id: createId(),
        revision: 0,
        isDirty: false,
        originalContent: file.content,
        savedEncoding: file.encoding,
        savedLineEnding: file.lineEnding,
      };
      set((state) => ({ files: [...state.files, added], activeFileId: added.id }));
      showInActivePane(added.id);
      return added.id;
    },

    updateFile: (id, content) => {
      pendingUpdates.set(id, content);
      updateFrame ??= requestAnimationFrame(() => get().flushUpdates());
    },

    flushUpdates: () => {
      if (updateFrame !== null) cancelAnimationFrame(updateFrame);
      updateFrame = null;
      if (pendingUpdates.size === 0) return;
      const updates = pendingUpdates;
      pendingUpdates = new Map();
      set((state) => ({
        files: state.files.map((file) => {
          const content = updates.get(file.id);
          if (content === undefined || content === file.content) return file;
          return withDirtyState({ ...file, content, lastModified: Date.now() });
        }),
      }));
    },

    removeFile: (id) => {
      pendingUpdates.delete(id);
      const { files, activeFileId } = get();
      const index = files.findIndex((file) => file.id === id);
      const remaining = files.filter((file) => file.id !== id);
      const neighbor = remaining[Math.min(index, remaining.length - 1)]?.id ?? null;
      const nextActiveId = activeFileId === id ? neighbor : activeFileId;
      set({ files: remaining, activeFileId: nextActiveId });
      useSplitViewStore.getState().replaceFile(id, nextActiveId);
    },

    setActiveFileId: (id) => {
      set({ activeFileId: id });
      showInActivePane(id);
    },

    getActiveFile: () => {
      const { files, activeFileId } = get();
      return files.find((file) => file.id === activeFileId);
    },

    markAsSaved: (id, saved) =>
      updateOne(id, (file) =>
        withDirtyState({
          ...file,
          name: saved.name ?? file.name,
          originalContent: saved.content,
          savedEncoding: file.encoding,
          savedLineEnding: file.lineEnding,
          diskModified: saved.diskModified ?? file.diskModified,
        })
      ),

    setFileFormat: (id, format) => updateOne(id, (file) => withDirtyState({ ...file, ...format })),

    reloadFile: (id, reloaded) => {
      pendingUpdates.delete(id);
      updateOne(id, (file) => {
        const next = { ...file, ...reloaded };
        return {
          ...next,
          revision: file.revision + 1,
          originalContent: next.content,
          savedEncoding: next.encoding,
          savedLineEnding: next.lineEnding,
          isDirty: false,
        };
      });
    },

    renameFile: (id, name) =>
      updateOne(id, (file) => ({ ...file, name, lastModified: Date.now() })),

    reorderFiles: (fromIndex, toIndex) =>
      set((state) => {
        const files = [...state.files];
        if (!files[fromIndex] || !files[toIndex] || fromIndex === toIndex) return state;
        files.splice(toIndex, 0, ...files.splice(fromIndex, 1));
        return { files };
      }),
  };
});
