import { useEffect } from 'react';
import { useEditorStore } from '@/lib/store/editor-settings-store';
import { useFileStore } from '@/lib/store/file-store';
import { encodeText } from '@/lib/utils/editor/encoding';
import {
  getFileHandle,
  hasWritePermission,
  pruneFileHandles,
  writeFileHandle,
} from '@/lib/utils/editor/file-handles';

const saveDirtyFiles = async () => {
  for (const file of useFileStore.getState().files) {
    if (!file.isDirty) continue;
    const handle = await getFileHandle(file.id);
    if (!handle || !(await hasWritePermission(handle, false))) continue;

    try {
      const encoded = encodeText(
        file.content,
        file.encoding ?? 'utf-8',
        file.lineEnding ?? useEditorStore.getState().settings.defaultLineEnding
      );
      if (encoded.unencodable.length > 0) continue;
      const onDisk = await handle.getFile();
      if (file.diskModified && onDisk.lastModified > file.diskModified) continue;

      const diskModified = await writeFileHandle(handle, encoded.bytes);
      useFileStore.getState().markAsSaved(file.id, { content: file.content, diskModified });
    } catch (error) {
      console.warn('[AutoSave] Failed to save:', file.name, error);
    }
  }
};

export const useAutoSave = () => {
  const enabled = useEditorStore((state) => state.settings.autoSaveToDisk);
  const interval = useEditorStore((state) => state.settings.autoSaveInterval);
  const hasHydrated = useFileStore((state) => state.isHydrated);
  const fileIds = useFileStore((state) => state.files.map((file) => file.id).join(','));

  useEffect(() => {
    if (!hasHydrated) return;
    void pruneFileHandles(fileIds.split(','));
  }, [hasHydrated, fileIds]);

  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => void saveDirtyFiles(), interval * 1000);
    return () => clearInterval(timer);
  }, [enabled, interval]);
};
