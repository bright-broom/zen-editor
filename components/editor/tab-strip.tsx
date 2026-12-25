import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import { ChevronDown, Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { FileMenuItems } from '@/components/editor/file-menu-items';
import { UnsavedMark } from '@/components/editor/unsaved-mark';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { IconButton } from '@/components/ui/icon-button';
import { useFileTabs } from '@/hooks/editor/use-file-tabs';
import type { AppCommand } from '@/hooks/editor/use-commands';
import { useFileStore, type FileData } from '@/lib/store/file-store';
import { activateAdjacentFile } from '@/lib/store/workspace';
import { cn } from '@/lib/utils';

interface TabProps {
  file: FileData;
  index: number;
  isActive: boolean;
  draggedIndex: number | null;
  onDragStart: (index: number | null) => void;
}

const Tab = ({ file, index, isActive, draggedIndex, onDragStart }: TabProps) => {
  const { t } = useTranslation();
  const { closeFiles, renameFile } = useFileTabs();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDropTarget, setIsDropTarget] = useState(false);
  const tabRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isActive) tabRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [isActive]);

  const handleDragOver = (event: DragEvent) => {
    if (draggedIndex === null) return;
    event.preventDefault();
    setIsDropTarget(draggedIndex !== index);
  };

  const handleDrop = (event: DragEvent) => {
    if (draggedIndex === null) return;
    event.preventDefault();
    setIsDropTarget(false);
    useFileStore.getState().reorderFiles(draggedIndex, index);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') activateAdjacentFile(1);
    else if (event.key === 'ArrowLeft') activateAdjacentFile(-1);
    else if (event.key === 'Delete') closeFiles([file.id]);
    else return;
    event.preventDefault();
  };

  return (
    <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
      <div
        ref={tabRef}
        className={cn(
          'group relative flex h-8 max-w-56 shrink-0 items-center self-end rounded-t-lg text-[0.8125rem]',
          isActive
            ? 'bg-background text-foreground'
            : 'text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground',
          draggedIndex === index && 'opacity-50',
          isDropTarget && 'bg-accent'
        )}
        draggable
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', file.name);
          onDragStart(index);
        }}
        onDragEnd={() => onDragStart(null)}
        onDragOver={handleDragOver}
        onDragLeave={() => setIsDropTarget(false)}
        onDrop={handleDrop}
        onContextMenu={(event) => {
          event.preventDefault();
          setIsMenuOpen(true);
        }}
        onAuxClick={(event) => {
          if (event.button === 1) closeFiles([file.id]);
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={isActive}
          tabIndex={isActive ? 0 : -1}
          title={file.name}
          onClick={() => useFileStore.getState().setActiveFileId(file.id)}
          onDoubleClick={() => renameFile(file.id)}
          onKeyDown={handleKeyDown}
          className="flex h-full min-w-0 items-center gap-2 rounded-t-lg pl-3 pr-1"
        >
          <span className="truncate">{file.name}</span>
          {file.isDirty && <UnsavedMark />}
        </button>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            tabIndex={-1}
            aria-label={t('tabs.menu', { name: file.name })}
            className={cn(
              'hover-tint flex h-5 w-4 items-center justify-center rounded opacity-0 focus-visible:opacity-100 group-hover:opacity-100',
              isMenuOpen && 'opacity-100'
            )}
          >
            <ChevronDown className="h-3 w-3" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <button
          type="button"
          tabIndex={-1}
          aria-label={t('tabs.close', { name: file.name })}
          onClick={() => closeFiles([file.id])}
          className={cn(
            'hover-tint mr-1.5 flex h-5 w-5 items-center justify-center rounded',
            !isActive && 'opacity-0 focus-visible:opacity-100 group-hover:opacity-100'
          )}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <DropdownMenuContent align="start">
          <FileMenuItems fileId={file.id} />
        </DropdownMenuContent>
      </div>
    </DropdownMenu>
  );
};

export const TabStrip = ({ newFile }: { newFile: AppCommand }) => {
  const { t } = useTranslation();
  const files = useFileStore((state) => state.files);
  const activeFileId = useFileStore((state) => state.activeFileId);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  return (
    <div className="titlebar flex h-10 shrink-0 items-end gap-1 px-2">
      <div
        role="tablist"
        aria-label={t('tabs.title')}
        className="scrollbar-none flex min-w-0 items-end overflow-x-auto"
      >
        {files.map((file, index) => (
          <Tab
            key={file.id}
            file={file}
            index={index}
            isActive={file.id === activeFileId}
            draggedIndex={draggedIndex}
            onDragStart={setDraggedIndex}
          />
        ))}
      </div>
      <IconButton
        icon={Plus}
        label={newFile.label}
        shortcut={newFile.shortcut}
        size="sm"
        onClick={newFile.run}
        className="mb-0.5"
      />
    </div>
  );
};
