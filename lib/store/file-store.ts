import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createSafeStorage } from '@/lib/store/storage';
import { useSplitViewStore } from '@/lib/store/split-view-store';
import { reorderArray } from '@/lib/utils/data/array';
import type { FileEncoding, LineEnding } from '@/lib/utils/editor/encoding';

export interface FileData {
  id: string;
  name: string;
  content: string;
  path: string;
  lastModified: number;
  isDirty?: boolean;
  originalContent?: string;
  encoding?: FileEncoding;
  lineEnding?: LineEnding;
  savedEncoding?: FileEncoding;
  savedLineEnding?: LineEnding;
  diskModified?: number;
}

interface SavedState {
  content: string;
  name?: string;
  diskModified?: number;
}

const isFileDirty = (file: FileData): boolean =>
  file.content !== file.originalContent ||
  file.encoding !== file.savedEncoding ||
  file.lineEnding !== file.savedLineEnding;

interface FileStore {
  files: FileData[];
  activeFileId: string | null;
  _hasHydrated: boolean;
  addFile: (file: Omit<FileData, 'id'>) => string;
  updateFile: (id: string, content: string) => void;
  flushUpdates: () => void;
  removeFile: (id: string) => void;
  setActiveFileId: (id: string | null) => void;
  getActiveFile: () => FileData | undefined;
  setHasHydrated: (state: boolean) => void;
  markAsSaved: (id: string, saved?: SavedState) => void;
  setFileFormat: (id: string, format: { encoding?: FileEncoding; lineEnding?: LineEnding }) => void;
  reloadFile: (id: string, file: Partial<FileData> & { content: string }) => void;
  renameFile: (id: string, name: string) => void;
  reorderFiles: (fromIndex: number, toIndex: number) => void;
}

let pendingUpdates: Map<string, string> = new Map();
let updateRafId: number | null = null;

export const useFileStore = create<FileStore>()(
  persist(
    (set, get) => ({
      files: [],
      activeFileId: null,
      _hasHydrated: false,

      setHasHydrated: (state) => {
        set({ _hasHydrated: state });
      },

      addFile: (file) => {
        const newFile = {
          ...file,
          id:
            typeof crypto !== 'undefined' && crypto.randomUUID
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
          isDirty: false,
          originalContent: file.content,
          savedEncoding: file.encoding,
          savedLineEnding: file.lineEnding,
        };
        set((state) => ({
          files: [...state.files, newFile],
          activeFileId: newFile.id,
        }));
        return newFile.id;
      },

      updateFile: (id, content) => {
        pendingUpdates.set(id, content);

        if (updateRafId !== null) return;

        updateRafId = requestAnimationFrame(() => get().flushUpdates());
      },

      flushUpdates: () => {
        if (updateRafId !== null) cancelAnimationFrame(updateRafId);
        updateRafId = null;
        if (pendingUpdates.size === 0) return;
        const updates = pendingUpdates;
        pendingUpdates = new Map();

        set((state) => ({
          files: state.files.map((file) => {
            const newContent = updates.get(file.id);
            if (newContent === undefined || newContent === file.content) return file;

            const updated = { ...file, content: newContent, lastModified: Date.now() };
            return { ...updated, isDirty: isFileDirty(updated) };
          }),
        }));
      },

      removeFile: (id) => {
        useSplitViewStore.getState().clearFileFromPanes(id);
        pendingUpdates.delete(id);
        set((state) => {
          const index = state.files.findIndex((file) => file.id === id);
          const files = state.files.filter((file) => file.id !== id);
          const neighbor = files[Math.min(index, files.length - 1)];
          return {
            files,
            activeFileId: state.activeFileId === id ? (neighbor?.id ?? null) : state.activeFileId,
          };
        });
      },

      setActiveFileId: (id) => {
        set({ activeFileId: id });
      },

      getActiveFile: () => {
        const { files, activeFileId } = get();
        return files.find((file) => file.id === activeFileId);
      },

      markAsSaved: (id, saved) => {
        set((state) => ({
          files: state.files.map((file) => {
            if (file.id !== id) return file;
            const updated = {
              ...file,
              name: saved?.name ?? file.name,
              originalContent: saved?.content ?? file.content,
              savedEncoding: file.encoding,
              savedLineEnding: file.lineEnding,
              diskModified: saved?.diskModified ?? file.diskModified,
            };
            return { ...updated, isDirty: isFileDirty(updated) };
          }),
        }));
      },

      setFileFormat: (id, format) => {
        set((state) => ({
          files: state.files.map((file) => {
            if (file.id !== id) return file;
            const updated = { ...file, ...format };
            return { ...updated, isDirty: isFileDirty(updated) };
          }),
        }));
      },

      reloadFile: (id, reloaded) => {
        pendingUpdates.delete(id);
        set((state) => ({
          files: state.files.map((file) =>
            file.id === id
              ? {
                  ...file,
                  ...reloaded,
                  id,
                  originalContent: reloaded.content,
                  savedEncoding: reloaded.encoding ?? file.encoding,
                  savedLineEnding: reloaded.lineEnding ?? file.lineEnding,
                  isDirty: false,
                }
              : file
          ),
        }));
      },

      renameFile: (id, name) => {
        set((state) => ({
          files: state.files.map((file) =>
            file.id === id ? { ...file, name, lastModified: Date.now() } : file
          ),
        }));
      },

      reorderFiles: (fromIndex, toIndex) => {
        set((state) => {
          const { files } = state;
          if (
            fromIndex < 0 ||
            fromIndex >= files.length ||
            toIndex < 0 ||
            toIndex >= files.length ||
            fromIndex === toIndex
          ) {
            return state;
          }
          return { files: reorderArray(files, fromIndex, toIndex) };
        });
      },
    }),
    {
      name: 'zen-editor-files',
      storage: createSafeStorage(),
      partialize: (state) => ({
        files: state.files,
        activeFileId: state.activeFileId,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
