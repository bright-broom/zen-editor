import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { EditorFileHandle } from '@/lib/utils/editor/file-handles';

export interface NativeDocument {
  token: string;
  key: string;
  name: string;
}

interface DocumentContent {
  data: string;
  modified: number;
}

interface DocumentsPlugin {
  open: () => Promise<{ files: NativeDocument[] }>;
  create: (options: { name: string }) => Promise<{ files: NativeDocument[] }>;
  read: (options: { token: string }) => Promise<DocumentContent>;
  write: (options: { token: string; data: string }) => Promise<void>;
  share: (options: { name: string; data: string }) => Promise<void>;
  print: (options: { name: string; html: string }) => Promise<void>;
  leave: () => Promise<void>;
  addListener: ((
    event: 'filesOpened',
    listener: (event: { files: NativeDocument[] }) => void
  ) => Promise<PluginListenerHandle>) &
    ((event: 'back', listener: () => void) => Promise<PluginListenerHandle>);
}

export const Documents = registerPlugin<DocumentsPlugin>('Documents');

export class FileTooLargeError extends Error {}

const CHUNK_SIZE = 0x8000;

export const toBase64 = (bytes: Uint8Array): string => {
  const chunks: string[] = [];
  for (let index = 0; index < bytes.length; index += CHUNK_SIZE) {
    chunks.push(String.fromCharCode(...bytes.subarray(index, index + CHUNK_SIZE)));
  }
  return btoa(chunks.join(''));
};

export const fromBase64 = (data: string): Uint8Array<ArrayBuffer> => {
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes;
};

const toFileError = (error: unknown): unknown => {
  const code = (error as { code?: string }).code;
  if (code === 'NOT_FOUND') return new DOMException('The file is missing', 'NotFoundError');
  if (code === 'TOO_LARGE') return new FileTooLargeError();
  return error;
};

const nativeDocuments = new WeakMap<object, NativeDocument>();

export const createNativeHandle = (document: NativeDocument): EditorFileHandle => {
  const { token, key, name } = document;
  const handle = {
    kind: 'file',
    name,
    isSameEntry: async (other: object) => nativeDocuments.get(other)?.key === key,
    getFile: async () => {
      try {
        const { data, modified } = await Documents.read({ token });
        return new File([fromBase64(data)], name, { lastModified: modified });
      } catch (error) {
        throw toFileError(error);
      }
    },
    createWritable: async () => {
      let content = new Uint8Array();
      return {
        write: async (bytes: Uint8Array<ArrayBuffer>) => {
          content = bytes;
        },
        abort: async () => {},
        close: async () => {
          try {
            await Documents.write({ token, data: toBase64(content) });
          } catch (error) {
            throw toFileError(error);
          }
        },
      };
    },
  } as unknown as EditorFileHandle;
  nativeDocuments.set(handle, { token, key, name });
  return handle;
};

export const toStoredHandle = (handle: EditorFileHandle): EditorFileHandle | NativeDocument =>
  nativeDocuments.get(handle) ?? handle;

export const fromStoredHandle = (stored: EditorFileHandle | NativeDocument): EditorFileHandle =>
  'token' in stored ? createNativeHandle(stored) : stored;

export const openNativeDocuments = async (): Promise<EditorFileHandle[] | null> => {
  const { files } = await Documents.open();
  return files.length > 0 ? files.map(createNativeHandle) : null;
};

export const createNativeDocument = async (name: string): Promise<EditorFileHandle | null> => {
  const { files } = await Documents.create({ name });
  return files.length > 0 ? createNativeHandle(files[0]) : null;
};
