import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useEditorStore } from '@/lib/store/editor-settings-store';
import { useFileStore } from '@/lib/store/file-store';
import { toast } from '@/components/ui/use-toast';
import { FileTooLargeError } from '@/lib/native/documents';
import { validateFile, downloadAsFile } from '@/lib/utils';
import {
  BinaryFileError,
  ENCODING_LABELS,
  decodeText,
  encodeText,
  type FileEncoding,
} from '@/lib/utils/editor/encoding';
import {
  canOpenWithPicker,
  canSaveWithPicker,
  findFileIdByHandle,
  getFileHandle,
  hasWritePermission,
  pickFileToSave,
  pickFilesToOpen,
  setFileHandle,
  writeFileHandle,
  type EditorFileHandle,
} from '@/lib/utils/editor/file-handles';

export interface OpenSource {
  file: File;
  handle?: EditorFileHandle;
}

const UNTITLED_PATTERN = /^untitled(?:-\d+)?\.txt$/;
const MAX_LISTED_CHARS = 10;

const getUntitledName = (): string => {
  const names = new Set(useFileStore.getState().files.map((file) => file.name));
  for (let index = 1; ; index++) {
    const name = index === 1 ? 'untitled.txt' : `untitled-${index}.txt`;
    if (!names.has(name)) return name;
  }
};

const isMissingFileError = (error: unknown): boolean =>
  error instanceof DOMException && error.name === 'NotFoundError';

const pickFilesWithInput = (): Promise<File[]> =>
  new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.onchange = () => resolve(Array.from(input.files ?? []));
    input.oncancel = () => resolve([]);
    input.click();
  });

export const useFileOperations = () => {
  const { t } = useTranslation();

  const showError = useCallback(
    (description: string) =>
      toast({ title: t('error.fileError'), description, variant: 'destructive' }),
    [t]
  );

  const showSaveError = useCallback(
    (description: string) =>
      toast({ title: t('error.saveError'), description, variant: 'destructive' }),
    [t]
  );

  const handleNewFile = useCallback(() => {
    const { defaultEncoding, defaultLineEnding } = useEditorStore.getState().settings;
    useFileStore.getState().addFile({
      name: getUntitledName(),
      content: '',
      lastModified: Date.now(),
      encoding: defaultEncoding,
      lineEnding: defaultLineEnding,
    });
  }, []);

  const openSource = useCallback(
    async ({ file, handle }: OpenSource) => {
      const validation = validateFile(file);
      if (!validation.valid) {
        showError(`${file.name}: ${t(validation.errorKey)}`);
        return;
      }

      try {
        const decoded = decodeText(new Uint8Array(await file.arrayBuffer()));
        const store = useFileStore.getState();
        const loaded = {
          name: validation.sanitizedName,
          content: decoded.content,
          lastModified: file.lastModified,
          diskModified: file.lastModified,
          encoding: decoded.encoding,
          lineEnding: decoded.lineEnding ?? useEditorStore.getState().settings.defaultLineEnding,
        };

        const existingId = handle ? await findFileIdByHandle(handle) : undefined;
        const existing = store.files.find((candidate) => candidate.id === existingId);
        if (existing) {
          if (!existing.isDirty && existing.content !== loaded.content) {
            store.reloadFile(existing.id, loaded);
          }
          store.setActiveFileId(existing.id);
          return;
        }

        const blank = store.files.find(
          (candidate) =>
            UNTITLED_PATTERN.test(candidate.name) && candidate.content === '' && !candidate.isDirty
        );
        const blankHandle = blank ? await getFileHandle(blank.id) : undefined;

        const id = store.addFile(loaded);
        if (handle) await setFileHandle(id, handle);
        if (blank && !blankHandle) useFileStore.getState().removeFile(blank.id);
      } catch (error) {
        const key = error instanceof BinaryFileError ? 'error.binaryFile' : 'error.fileReadFailed';
        showError(`${file.name}: ${t(key)}`);
      }
    },
    [showError, t]
  );

  const openSources = useCallback(
    async (sources: OpenSource[]) => {
      for (const source of sources) await openSource(source);
    },
    [openSource]
  );

  const openHandles = useCallback(
    async (handles: EditorFileHandle[]) => {
      for (const handle of handles) {
        try {
          await openSource({ file: await handle.getFile(), handle });
        } catch (error) {
          const key =
            error instanceof FileTooLargeError ? 'error.fileTooLarge' : 'error.fileReadFailed';
          showError(`${handle.name}: ${t(key)}`);
        }
      }
    },
    [openSource, showError, t]
  );

  const handleOpen = useCallback(async () => {
    try {
      if (canOpenWithPicker()) {
        await openHandles((await pickFilesToOpen()) ?? []);
      } else {
        await openSources((await pickFilesWithInput()).map((file) => ({ file })));
      }
    } catch {
      showError(t('error.fileReadFailed'));
    }
  }, [openHandles, openSources, showError, t]);

  const save = useCallback(
    async (saveAs: boolean) => {
      useFileStore.getState().flushUpdates();
      const store = useFileStore.getState();
      const file = store.getActiveFile();
      if (!file) return;

      const model = {
        content: file.content,
        encoding: file.encoding ?? ('utf-8' as FileEncoding),
        lineEnding: file.lineEnding ?? useEditorStore.getState().settings.defaultLineEnding,
      };
      let encoded = encodeText(model.content, model.encoding, model.lineEnding);

      if (encoded.unencodable.length > 0) {
        const confirmed = window.confirm(
          t('file.unencodable', {
            encoding: ENCODING_LABELS[model.encoding],
            chars: encoded.unencodable.slice(0, MAX_LISTED_CHARS).join(' '),
          })
        );
        if (!confirmed) return;
        model.encoding = 'utf-8';
        encoded = encodeText(model.content, model.encoding, model.lineEnding);
      }

      const writeTo = async (handle: EditorFileHandle) => {
        const diskModified = await writeFileHandle(handle, encoded.bytes);
        await setFileHandle(file.id, handle);
        const current = useFileStore.getState();
        current.setFileFormat(file.id, {
          encoding: model.encoding,
          lineEnding: model.lineEnding,
        });
        current.markAsSaved(file.id, {
          content: model.content,
          name: handle.name,
          diskModified,
        });
        toast({ title: t('file.saved'), description: handle.name, duration: 2000 });
      };

      const saveWithPicker = async () => {
        const picked = await pickFileToSave(file.name);
        if (picked) await writeTo(picked);
      };

      try {
        const handle = saveAs ? undefined : await getFileHandle(file.id);

        if (handle) {
          if (!(await hasWritePermission(handle, true))) {
            showSaveError(t('file.permissionDenied'));
            return;
          }
          try {
            const onDisk = await handle.getFile();
            if (
              file.diskModified &&
              onDisk.lastModified > file.diskModified &&
              !window.confirm(t('file.changedOnDisk', { name: handle.name }))
            ) {
              return;
            }
            await writeTo(handle);
          } catch (error) {
            if (!isMissingFileError(error)) throw error;
            await saveWithPicker();
          }
          return;
        }

        if (canSaveWithPicker()) {
          await saveWithPicker();
          return;
        }

        downloadAsFile(encoded.bytes, file.name);
        store.setFileFormat(file.id, {
          encoding: model.encoding,
          lineEnding: model.lineEnding,
        });
        store.markAsSaved(file.id, { content: model.content });
        toast({ title: t('file.downloaded'), description: file.name, duration: 2000 });
      } catch {
        showSaveError(t('file.saveFailed'));
      }
    },
    [showSaveError, t]
  );

  const handleSave = useCallback(() => save(false), [save]);
  const handleSaveAs = useCallback(() => save(true), [save]);

  return {
    handleNewFile,
    handleSave,
    handleSaveAs,
    handleOpen,
    openHandles,
    openSources,
  };
};
