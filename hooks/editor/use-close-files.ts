'use client';

import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useFileStore } from '@/lib/store/file-store';

export const useCloseFiles = () => {
  const { t } = useTranslation();

  return useCallback(
    (fileIds: string[]): boolean => {
      useFileStore.getState().flushUpdates();
      const { files, removeFile } = useFileStore.getState();
      const unsaved = files.filter((file) => fileIds.includes(file.id) && file.isDirty);
      if (unsaved.length > 0) {
        const message =
          unsaved.length === 1
            ? t('file.closeUnsaved', { name: unsaved[0].name })
            : t('file.closeUnsavedMany', { total: unsaved.length });
        if (!window.confirm(message)) return false;
      }
      fileIds.forEach((id) => removeFile(id));
      return true;
    },
    [t]
  );
};
