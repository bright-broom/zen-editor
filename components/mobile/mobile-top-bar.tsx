import { BookOpen, ChevronDown, Ellipsis, PencilLine } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { UnsavedMark } from '@/components/editor/unsaved-mark';
import { IconButton } from '@/components/ui/icon-button';
import type { CommandMap } from '@/hooks/editor/use-commands';
import { useFileStore } from '@/lib/store/file-store';
import { useViewStore } from '@/lib/store/view-store';

export const MobileTopBar = ({ commands }: { commands: CommandMap }) => {
  const { t } = useTranslation();
  const name = useFileStore((state) => state.getActiveFile()?.name ?? '');
  const isDirty = useFileStore((state) => state.getActiveFile()?.isDirty ?? false);
  const fileCount = useFileStore((state) => state.files.length);
  const openPanel = useViewStore((state) => state.openPanel);
  const { togglePreview } = commands;

  return (
    <header className="flex shrink-0 items-center border-b bg-background pl-1.5 pr-1 pt-[env(safe-area-inset-top)]">
      <button
        type="button"
        aria-label={t('mobile.openFiles', { name, total: fileCount })}
        onClick={() => openPanel('files')}
        className="hover-tint flex h-11 min-w-0 items-center gap-2 rounded-lg px-2.5"
      >
        <span className="truncate text-[0.9375rem] font-bold">{name}</span>
        {isDirty && <UnsavedMark />}
        {fileCount > 1 && (
          <span className="shrink-0 rounded bg-secondary px-1.5 text-xs tabular-nums leading-5">
            {fileCount}
          </span>
        )}
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
      <span className="flex-1" />
      <IconButton
        icon={togglePreview.isActive ? PencilLine : BookOpen}
        label={togglePreview.isActive ? t('mobile.edit') : togglePreview.label}
        size="touch"
        onClick={togglePreview.run}
      />
      <IconButton
        icon={Ellipsis}
        label={t('mobile.more')}
        size="touch"
        onClick={commands.openCommands.run}
      />
    </header>
  );
};
