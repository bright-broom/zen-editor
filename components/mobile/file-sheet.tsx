import { Ellipsis, FilePlus2, FolderOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { FileMenuItems } from '@/components/editor/file-menu-items';
import { UnsavedMark } from '@/components/editor/unsaved-mark';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { IconButton } from '@/components/ui/icon-button';
import { Sheet } from '@/components/ui/sheet';
import type { CommandMap } from '@/hooks/editor/use-commands';
import { useFileStore } from '@/lib/store/file-store';
import { useViewStore } from '@/lib/store/view-store';
import { cn } from '@/lib/utils';

export const FileSheet = ({ commands }: { commands: CommandMap }) => {
  const { t } = useTranslation();
  const files = useFileStore((state) => state.files);
  const activeFileId = useFileStore((state) => state.activeFileId);
  const closePanel = useViewStore((state) => state.closePanel);

  const runAndClose = (run: () => void) => () => {
    run();
    closePanel();
  };

  return (
    <Sheet
      title={t('tabs.title')}
      onClose={closePanel}
      footer={
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="lg"
            className="flex-1"
            onClick={runAndClose(commands.openFile.run)}
          >
            <FolderOpen className="h-4 w-4" aria-hidden="true" />
            {t('toolbar.openFile')}
          </Button>
          <Button size="lg" className="flex-1" onClick={runAndClose(commands.newFile.run)}>
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            {t('toolbar.newFile')}
          </Button>
        </div>
      }
    >
      <ul className="px-2 pb-2">
        {files.map((file) => (
          <li
            key={file.id}
            className={cn('flex items-center rounded-lg', file.id === activeFileId && 'bg-accent')}
          >
            <button
              type="button"
              aria-current={file.id === activeFileId}
              onClick={runAndClose(() => useFileStore.getState().setActiveFileId(file.id))}
              className="flex min-h-14 min-w-0 flex-1 flex-col justify-center rounded-lg px-3 text-left"
            >
              <span className="flex w-full items-center gap-2">
                <span className="truncate text-[0.9375rem]">{file.name}</span>
                {file.isDirty && <UnsavedMark />}
              </span>
              <span className="w-full truncate text-xs text-muted-foreground">
                {file.content.trimStart().split('\n', 1)[0].slice(0, 60) || t('mobile.emptyFile')}
              </span>
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <IconButton
                  icon={Ellipsis}
                  label={t('tabs.menu', { name: file.name })}
                  size="touch"
                />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="[&_[role=menuitem]]:h-11">
                <FileMenuItems fileId={file.id} />
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        ))}
      </ul>
    </Sheet>
  );
};
