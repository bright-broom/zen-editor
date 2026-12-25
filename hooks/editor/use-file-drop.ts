'use client';

import { useCallback, useState, type DragEvent } from 'react';
import { useFileOperations, type OpenSource } from '@/hooks/editor/use-file-operations';
import type { EditorFileHandle } from '@/lib/utils/editor/file-handles';

interface HandleDataTransferItem extends DataTransferItem {
  getAsFileSystemHandle?: () => Promise<FileSystemHandle | null>;
}

const isFileDrag = (event: DragEvent): boolean => event.dataTransfer.types.includes('Files');

const readItem = async (item: HandleDataTransferItem): Promise<OpenSource | null> => {
  const file = item.getAsFile();
  const handle = await item.getAsFileSystemHandle?.().catch(() => null);
  if (handle?.kind === 'directory' || !file) return null;
  return { file, handle: (handle as EditorFileHandle | null) ?? undefined };
};

export const useFileDrop = () => {
  const { openSources } = useFileOperations();
  const [isDropTarget, setIsDropTarget] = useState(false);

  const onDragOverCapture = useCallback((event: DragEvent) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'copy';
    setIsDropTarget(true);
  }, []);

  const onDragLeave = useCallback((event: DragEvent) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setIsDropTarget(false);
  }, []);

  const onDropCapture = useCallback(
    async (event: DragEvent) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
      setIsDropTarget(false);
      const items = Array.from(event.dataTransfer.items).filter((item) => item.kind === 'file');
      const sources = await Promise.all(items.map(readItem));
      await openSources(sources.filter((source): source is OpenSource => source !== null));
    },
    [openSources]
  );

  return { isDropTarget, dropHandlers: { onDragOverCapture, onDragLeave, onDropCapture } };
};
