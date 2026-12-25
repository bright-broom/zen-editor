import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useFileStore } from '@/lib/store/file-store';
import { detachFileHandle } from '@/lib/utils/editor/file-handles';

export const useFileTabs = () => {
  const { t } = useTranslation();

  return useMemo(() => {
    const closeFiles = (fileIds: string[]): void => {
      useFileStore.getState().flushUpdates();
      const { files, removeFile } = useFileStore.getState();
      const unsaved = files.filter((file) => fileIds.includes(file.id) && file.isDirty);
      const message =
        unsaved.length === 1
          ? t('file.closeUnsaved', { name: unsaved[0].name })
          : t('file.closeUnsavedMany', { total: unsaved.length });
      if (unsaved.length > 0 && !window.confirm(message)) return;
      fileIds.forEach(removeFile);
    };

    const duplicateFile = (fileId: string): void => {
      const store = useFileStore.getState();
      store.flushUpdates();
      const file = useFileStore.getState().files.find((candidate) => candidate.id === fileId);
      if (!file) return;
      store.addFile({
        name: file.name.replace(
          /(\.[^.]*)?$/,
          (extension) => `${t('file.copySuffix')}${extension}`
        ),
        content: file.content,
        lastModified: Date.now(),
        encoding: file.encoding,
        lineEnding: file.lineEnding,
      });
    };

    const renameFile = (fileId: string): void => {
      const store = useFileStore.getState();
      const file = store.files.find((candidate) => candidate.id === fileId);
      const name = file && window.prompt(t('file.renamePrompt'), file.name)?.trim();
      if (!name || name === file.name) return;
      store.renameFile(fileId, name);
      void detachFileHandle(fileId);
    };

    return { closeFiles, duplicateFile, renameFile };
  }, [t]);
};
