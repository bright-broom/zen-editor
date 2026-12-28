import {
  createNativeDocument,
  fromStoredHandle,
  openNativeDocuments,
  toStoredHandle,
} from '@/lib/native/documents';
import { isNativeApp } from '@/lib/native/platform';

type PermissionMode = { mode: 'read' | 'readwrite' };

export interface EditorFileHandle extends FileSystemFileHandle {
  queryPermission?: (descriptor: PermissionMode) => Promise<PermissionState>;
  requestPermission?: (descriptor: PermissionMode) => Promise<PermissionState>;
}

interface FilePickerWindow {
  showOpenFilePicker?: (options?: { multiple?: boolean }) => Promise<EditorFileHandle[]>;
  showSaveFilePicker?: (options?: { suggestedName?: string }) => Promise<EditorFileHandle>;
}

const DB_NAME = 'zen-editor-handles';
const STORE_NAME = 'handles';

const handles = new Map<string, EditorFileHandle>();
let restorePromise: Promise<void> | null = null;

const getPickers = (): FilePickerWindow =>
  typeof window === 'undefined' ? {} : (window as unknown as FilePickerWindow);

export const canOpenWithPicker = (): boolean => isNativeApp || !!getPickers().showOpenFilePicker;
export const canSaveWithPicker = (): boolean => isNativeApp || !!getPickers().showSaveFilePicker;

const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException && error.name === 'AbortError';

export const pickFilesToOpen = async (): Promise<EditorFileHandle[] | null> => {
  if (isNativeApp) return openNativeDocuments();
  try {
    return (await getPickers().showOpenFilePicker?.({ multiple: true })) ?? null;
  } catch (error) {
    if (isAbortError(error)) return null;
    throw error;
  }
};

export const pickFileToSave = async (suggestedName: string): Promise<EditorFileHandle | null> => {
  if (isNativeApp) return createNativeDocument(suggestedName);
  try {
    return (await getPickers().showSaveFilePicker?.({ suggestedName })) ?? null;
  } catch (error) {
    if (isAbortError(error)) return null;
    throw error;
  }
};

const openDatabase = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const withStore = async <T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> => {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = run(database.transaction(STORE_NAME, mode).objectStore(STORE_NAME));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    database.close();
  }
};

const restoreHandles = (): Promise<void> => {
  restorePromise ??= (async () => {
    if (typeof indexedDB === 'undefined') return;
    try {
      const keys = await withStore('readonly', (store) => store.getAllKeys());
      const values = await withStore('readonly', (store) => store.getAll());
      keys.forEach((key, index) => {
        const id = String(key);
        if (!handles.has(id)) handles.set(id, fromStoredHandle(values[index]));
      });
    } catch (error) {
      console.warn('[FileHandles] Failed to restore file handles:', error);
    }
  })();
  return restorePromise;
};

export const getFileHandle = async (fileId: string): Promise<EditorFileHandle | undefined> => {
  await restoreHandles();
  return handles.get(fileId);
};

export const setFileHandle = async (fileId: string, handle: EditorFileHandle): Promise<void> => {
  handles.set(fileId, handle);
  if (typeof indexedDB === 'undefined') return;
  try {
    await withStore('readwrite', (store) => store.put(toStoredHandle(handle), fileId));
  } catch (error) {
    console.warn('[FileHandles] Failed to persist file handle:', error);
  }
};

export const detachFileHandle = async (fileId: string): Promise<void> => {
  await restoreHandles();
  if (!handles.delete(fileId)) return;
  try {
    await withStore('readwrite', (store) => store.delete(fileId));
  } catch (error) {
    console.warn('[FileHandles] Failed to delete file handle:', error);
  }
};

export const pruneFileHandles = async (openFileIds: string[]): Promise<void> => {
  await restoreHandles();
  const open = new Set(openFileIds);
  for (const id of [...handles.keys()]) {
    if (!open.has(id)) await detachFileHandle(id);
  }
};

export const findFileIdByHandle = async (handle: EditorFileHandle): Promise<string | undefined> => {
  await restoreHandles();
  for (const [id, candidate] of handles) {
    if (await candidate.isSameEntry(handle)) return id;
  }
  return undefined;
};

export const hasWritePermission = async (
  handle: EditorFileHandle,
  prompt: boolean
): Promise<boolean> => {
  if (!handle.queryPermission) return true;
  if ((await handle.queryPermission({ mode: 'readwrite' })) === 'granted') return true;
  if (!prompt || !handle.requestPermission) return false;
  return (await handle.requestPermission({ mode: 'readwrite' })) === 'granted';
};

export const writeFileHandle = async (
  handle: EditorFileHandle,
  bytes: Uint8Array
): Promise<number> => {
  const writable = await handle.createWritable();
  try {
    await writable.write(bytes as Uint8Array<ArrayBuffer>);
  } catch (error) {
    await writable.abort();
    throw error;
  }
  await writable.close();
  return (await handle.getFile()).lastModified;
};
