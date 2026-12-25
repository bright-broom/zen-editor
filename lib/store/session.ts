import { useFileStore, type FileData } from '@/lib/store/file-store';
import { safeLocalStorageGet, safeLocalStorageRemove, safeLocalStorageSet } from '@/lib/utils';

type StoredFile = Omit<FileData, 'originalContent' | 'revision'> & { originalContent?: string };

interface SessionMeta {
  order: string[];
  activeFileId: string | null;
}

interface Session extends SessionMeta {
  files: StoredFile[];
}

interface SessionCallbacks {
  onSaveError: () => void;
  onSecondaryWindow: () => void;
}

const DB_NAME = 'zen-editor-session';
const FILES = 'files';
const META = 'meta';
const META_KEY = 'session';
const JOURNAL_KEY = 'zen-editor-journal';
const LEGACY_KEY = 'zen-editor-files';
const LOCK_NAME = 'zen-editor-session';
const SAVE_DELAY_MS = 400;
const LOCK_TIMEOUT_MS = 1500;

const toStored = ({ originalContent, revision: _revision, ...file }: FileData): StoredFile =>
  originalContent === file.content ? file : { ...file, originalContent };

const fromStored = (file: StoredFile): FileData => ({
  ...file,
  revision: 0,
  isDirty: file.isDirty ?? false,
  originalContent: file.originalContent ?? file.content,
});

const waitFor = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const openDatabase = (): Promise<IDBDatabase> => {
  const request = indexedDB.open(DB_NAME, 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore(FILES, { keyPath: 'id' });
    request.result.createObjectStore(META);
  };
  return waitFor(request);
};

const readDatabase = async (database: IDBDatabase): Promise<Session | null> => {
  const transaction = database.transaction([FILES, META], 'readonly');
  const [files, meta] = await Promise.all([
    waitFor<StoredFile[]>(transaction.objectStore(FILES).getAll()),
    waitFor<SessionMeta | undefined>(transaction.objectStore(META).get(META_KEY)),
  ]);
  return meta ? { ...meta, files } : null;
};

const readJson = <T>(key: string): T | null => {
  try {
    const value = safeLocalStorageGet(key);
    return value ? (JSON.parse(value) as T) : null;
  } catch {
    return null;
  }
};

const readLegacySession = (): Session | null => {
  const legacy = readJson<{ state?: { files?: StoredFile[]; activeFileId?: string | null } }>(
    LEGACY_KEY
  )?.state;
  if (!legacy?.files) return null;
  return {
    files: legacy.files,
    order: legacy.files.map((file) => file.id),
    activeFileId: legacy.activeFileId ?? null,
  };
};

export const mergeSessions = (saved: Session | null, journal: Session | null): Session | null => {
  if (!saved || !journal) return journal ?? saved;
  const files = new Map([...saved.files, ...journal.files].map((file) => [file.id, file]));
  return {
    order: journal.order,
    activeFileId: journal.activeFileId,
    files: journal.order.flatMap((id) => files.get(id) ?? []),
  };
};

const getOrderedFiles = ({ files, order }: Session): FileData[] => {
  const byId = new Map(files.map((file) => [file.id, file]));
  return order.flatMap((id) => {
    const file = byId.get(id);
    return file ? [fromStored(file)] : [];
  });
};

let hasStarted = false;

export const startSession = async (callbacks: SessionCallbacks): Promise<void> => {
  if (hasStarted) return;
  hasStarted = true;

  let database: IDBDatabase | null = null;
  let saved: Session | null = null;
  try {
    database = await openDatabase();
    saved = await readDatabase(database);
  } catch (error) {
    console.warn('[Session] Failed to read the saved session:', error);
  }

  const session = mergeSessions(saved ?? readLegacySession(), readJson<Session>(JOURNAL_KEY));
  useFileStore
    .getState()
    .hydrate(session ? getOrderedFiles(session) : [], session?.activeFileId ?? null);

  const persisted = new Map<string, FileData>();
  if (saved) {
    const savedIds = new Set(saved.files.map((file) => file.id));
    for (const id of savedIds) persisted.set(id, {} as FileData);
  }
  let timer: ReturnType<typeof setTimeout> | null = null;
  let canSave = !navigator.locks;
  let hasReportedError = false;

  const getChangedFiles = (): FileData[] =>
    useFileStore.getState().files.filter((file) => persisted.get(file.id) !== file);

  const getMeta = (): SessionMeta => {
    const { files, activeFileId } = useFileStore.getState();
    return { order: files.map((file) => file.id), activeFileId };
  };

  const save = async (): Promise<void> => {
    if (timer) clearTimeout(timer);
    timer = null;
    if (!canSave) return;
    const changed = getChangedFiles();
    const meta = getMeta();
    const removed = [...persisted.keys()].filter((id) => !meta.order.includes(id));
    try {
      if (!database) throw new Error('Database is unavailable');
      const transaction = database.transaction([FILES, META], 'readwrite');
      const store = transaction.objectStore(FILES);
      changed.forEach((file) => store.put(toStored(file)));
      removed.forEach((id) => store.delete(id));
      transaction.objectStore(META).put(meta, META_KEY);
      await new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error);
      });
      changed.forEach((file) => persisted.set(file.id, file));
      removed.forEach((id) => persisted.delete(id));
      safeLocalStorageRemove(LEGACY_KEY);
      if (getChangedFiles().length === 0) safeLocalStorageRemove(JOURNAL_KEY);
      hasReportedError = false;
    } catch (error) {
      console.warn('[Session] Failed to save the session:', error);
      if (!writeJournal() && !hasReportedError) {
        hasReportedError = true;
        callbacks.onSaveError();
      }
    }
  };

  const writeJournal = (): boolean =>
    safeLocalStorageSet(
      JOURNAL_KEY,
      JSON.stringify({ ...getMeta(), files: getChangedFiles().map(toStored) })
    );

  const saveBeforeLeaving = (): void => {
    useFileStore.getState().flushUpdates();
    if (!timer || !canSave) return;
    writeJournal();
    void save();
  };

  const scheduleSave = (): void => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void save(), SAVE_DELAY_MS);
  };

  useFileStore.subscribe((state, previous) => {
    if (state.files !== previous.files || state.activeFileId !== previous.activeFileId) {
      scheduleSave();
    }
  });
  window.addEventListener('pagehide', saveBeforeLeaving);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveBeforeLeaving();
  });

  if (!canSave) {
    let isSecondary = false;
    const secondaryTimer = setTimeout(() => {
      isSecondary = true;
      callbacks.onSecondaryWindow();
    }, LOCK_TIMEOUT_MS);
    void navigator.locks.request(LOCK_NAME, () => {
      if (isSecondary) return;
      clearTimeout(secondaryTimer);
      canSave = true;
      scheduleSave();
      return new Promise<void>(() => {});
    });
  } else {
    scheduleSave();
  }
};
