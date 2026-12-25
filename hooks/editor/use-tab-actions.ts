'use client';

import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useFileStore } from '@/lib/store/file-store';
import { getEventCoordinates } from '@/lib/utils';
import { detachFileHandle } from '@/lib/utils/editor/file-handles';
import { useCloseFiles } from '@/hooks/editor/use-close-files';

interface ContextMenuState {
  isOpen: boolean;
  position: { x: number; y: number };
  fileId: string;
  fileName: string;
}

export const useTabActions = () => {
  const { t } = useTranslation();
  const closeFiles = useCloseFiles();
  const files = useFileStore((state) => state.files);
  const activeFileId = useFileStore((state) => state.activeFileId);

  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    isOpen: false,
    position: { x: 0, y: 0 },
    fileId: '',
    fileName: '',
  });

  const handleTabLongPress = useCallback(
    (fileId: string, fileName: string, event: React.TouchEvent | React.MouseEvent) => {
      const { x, y } = getEventCoordinates(event);
      setContextMenu({ isOpen: true, position: { x, y }, fileId, fileName });
    },
    []
  );

  const closeContextMenu = useCallback(() => {
    setContextMenu((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const handleCloseTab = useCallback(() => {
    if (contextMenu.fileId) {
      closeFiles([contextMenu.fileId]);
    }
  }, [contextMenu.fileId, closeFiles]);

  const handleCloseLeftTabs = useCallback(() => {
    const store = useFileStore.getState();
    const targetIndex = store.files.findIndex((file) => file.id === contextMenu.fileId);
    if (targetIndex <= 0) return;

    closeFiles(store.files.slice(0, targetIndex).map((file) => file.id));
  }, [contextMenu.fileId, closeFiles]);

  const handleCloseRightTabs = useCallback(() => {
    const store = useFileStore.getState();
    const targetIndex = store.files.findIndex((file) => file.id === contextMenu.fileId);
    if (targetIndex < 0 || targetIndex >= store.files.length - 1) return;

    closeFiles(store.files.slice(targetIndex + 1).map((file) => file.id));
  }, [contextMenu.fileId, closeFiles]);

  const handleCloseOtherTabs = useCallback(() => {
    const ids = useFileStore.getState().files.map((file) => file.id);
    closeFiles(ids.filter((id) => id !== contextMenu.fileId));
  }, [contextMenu.fileId, closeFiles]);

  const handleCloseAllTabs = useCallback(() => {
    closeFiles(useFileStore.getState().files.map((file) => file.id));
  }, [closeFiles]);

  const handleDuplicateTab = useCallback(() => {
    if (contextMenu.fileId) {
      const store = useFileStore.getState();
      const file = store.files.find((f) => f.id === contextMenu.fileId);
      if (file) {
        store.addFile({
          name: `${file.name} ${t('common.copySuffix')}`,
          content: file.content,
          path: '',
          lastModified: Date.now(),
          encoding: file.encoding,
          lineEnding: file.lineEnding,
        });
      }
    }
  }, [contextMenu.fileId, t]);

  const handleRenameTab = useCallback(() => {
    if (contextMenu.fileId) {
      const newName = prompt(t('tabMenu.rename'), contextMenu.fileName);
      if (newName && newName.trim()) {
        useFileStore.getState().renameFile(contextMenu.fileId, newName.trim());
        void detachFileHandle(contextMenu.fileId);
      }
    }
  }, [contextMenu.fileId, contextMenu.fileName, t]);

  const switchToNextFile = useCallback(() => {
    const currentIndex = files.findIndex((f) => f.id === activeFileId);
    if (currentIndex < files.length - 1) {
      useFileStore.getState().setActiveFileId(files[currentIndex + 1].id);
    }
  }, [files, activeFileId]);

  const switchToPrevFile = useCallback(() => {
    const currentIndex = files.findIndex((f) => f.id === activeFileId);
    if (currentIndex > 0) {
      useFileStore.getState().setActiveFileId(files[currentIndex - 1].id);
    }
  }, [files, activeFileId]);

  const tabCapabilities = useMemo(() => {
    const targetIndex = files.findIndex((file) => file.id === contextMenu.fileId);
    const canLeft = targetIndex > 0;
    const canRight = targetIndex >= 0 && targetIndex < files.length - 1;
    const canOther = files.length > 1 && targetIndex >= 0;
    const canAll = files.length > 0;

    return {
      canCloseLeftTabs: canLeft,
      canCloseRightTabs: canRight,
      canCloseOtherTabs: canOther,
      canCloseAllTabs: canAll,
      closeLeftCount: canLeft ? targetIndex : 0,
      closeRightCount: canRight && targetIndex >= 0 ? files.length - targetIndex - 1 : 0,
      closeOtherCount: canOther ? files.length - 1 : 0,
      closeAllCount: files.length,
    };
  }, [files, contextMenu.fileId]);

  return {
    contextMenu,
    handleTabLongPress,
    closeContextMenu,
    handleCloseTab,
    handleCloseLeftTabs,
    handleCloseRightTabs,
    handleCloseOtherTabs,
    handleCloseAllTabs,
    handleDuplicateTab,
    handleRenameTab,
    switchToNextFile,
    switchToPrevFile,
    tabCapabilities,
  };
};
