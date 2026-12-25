'use client';

import { lazy, Suspense } from 'react';
import {
  Save,
  FolderOpen,
  Plus,
  Settings,
  RotateCcw,
  RotateCw,
  Search,
  Columns2,
  Rows2,
  X,
  TextCursorInput,
  AlignLeft,
  Scaling,
  BookOpen,
  FileDiff,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchStore } from '@/lib/store/search-store';
import { useSplitViewStore, useIsSplit } from '@/lib/store/split-view-store';
import { useFileStore } from '@/lib/store/file-store';
import { useViewStore } from '@/lib/store/view-store';
import { useIndentStore } from '@/lib/store/indent-store';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn, formatShortcut } from '@/lib/utils';
import { useMobileDetection } from '@/hooks/platform/use-mobile-detection';
import { useFileOperations } from '@/hooks/editor/use-file-operations';
import { useEditorActions } from '@/hooks/editor/use-editor-actions';

const SearchDialog = lazy(() =>
  import('@/components/editor/search').then((mod) => ({ default: mod.SearchDialog }))
);

interface ToolbarButtonProps {
  icon: React.ElementType;
  label: string;
  shortcut?: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}

const ToolbarButton = ({
  icon: Icon,
  label,
  shortcut,
  onClick,
  active,
  disabled,
}: ToolbarButtonProps) => {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
          className={cn(
            'mochi-toolbar-btn group',
            active && 'mochi-toolbar-btn-active',
            disabled && 'opacity-40 cursor-not-allowed pointer-events-none'
          )}
        >
          <Icon className="h-icon-sm w-icon-sm" strokeWidth={1.6} />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="mochi-tooltip">
        <span>{label}</span>
        {shortcut && <kbd className="mochi-kbd">{formatShortcut(shortcut)}</kbd>}
      </TooltipContent>
    </Tooltip>
  );
};

interface EditorToolbarProps {
  onOpenSettings?: () => void;
}

export function EditorToolbar({ onOpenSettings }: EditorToolbarProps) {
  const { t } = useTranslation();
  const { setIsOpen: setSearchOpen, isOpen: searchOpen } = useSearchStore();
  const { reset, splitActive } = useSplitViewStore();
  const isSplit = useIsSplit();
  const rulerVisible = useIndentStore((state) => state.rulerVisible);
  const setRulerVisible = useIndentStore((state) => state.setRulerVisible);
  const previewOpen = useViewStore((state) => state.previewOpen);
  const togglePreview = useViewStore((state) => state.togglePreview);
  const diffOpen = useViewStore((state) => state.diffOpen);
  const toggleDiff = useViewStore((state) => state.toggleDiff);
  const { isMobile, mounted } = useMobileDetection();
  const { handleNewFile, handleSave, handleOpen } = useFileOperations();
  const { handleUndo, handleRedo, handleIndent, handleOutdent } = useEditorActions();

  const handleSplit = (direction: 'vertical' | 'horizontal') => {
    const state = useFileStore.getState();
    const activeFile = state.files.find((f) => f.id === state.activeFileId);

    const sourceFile = activeFile || { name: 'untitled.txt', content: '' };
    const newFileId = state.addFile({
      name: `${sourceFile.name} ${t('common.copySuffix')}`,
      content: sourceFile.content,
      path: '',
      lastModified: Date.now(),
    });
    splitActive(direction, newFileId);
  };

  const showMobileUI = mounted && isMobile;

  if (showMobileUI) {
    return (
      <Suspense fallback={null}>
        {searchOpen && (
          <SearchDialog
            open={searchOpen}
            onOpenChange={setSearchOpen}
            onSearch={() => {}}
            onReplace={() => {}}
          />
        )}
      </Suspense>
    );
  }

  return (
    <>
      <div className="mochi-toolbar-modern flex items-center gap-0.5 px-2 py-1 w-full overflow-hidden">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={t('toolbar.settings')}
              className="mochi-toolbar-btn"
            >
              <Settings className="h-icon-sm w-icon-sm" strokeWidth={1.6} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="mochi-tooltip">
            <span>{t('toolbar.settings')}</span>
            <kbd className="mochi-kbd">{formatShortcut('Mod+,')}</kbd>
          </TooltipContent>
        </Tooltip>

        <div className="mochi-toolbar-separator" />

        <div className="mochi-toolbar-group">
          <ToolbarButton
            icon={Plus}
            label={t('toolbar.newFile')}
            shortcut="Mod+N"
            onClick={handleNewFile}
          />
          <ToolbarButton
            icon={Save}
            label={t('toolbar.save')}
            shortcut="Mod+S"
            onClick={handleSave}
          />
          <ToolbarButton
            icon={FolderOpen}
            label={t('toolbar.load')}
            shortcut="Mod+O"
            onClick={handleOpen}
          />
        </div>

        <div className="mochi-toolbar-separator" />

        <div className="mochi-toolbar-group">
          <ToolbarButton
            icon={RotateCcw}
            label={t('toolbar.undo')}
            shortcut="Mod+Z"
            onClick={handleUndo}
          />
          <ToolbarButton
            icon={RotateCw}
            label={t('toolbar.redo')}
            shortcut="Mod+Y"
            onClick={handleRedo}
          />
        </div>

        <div className="mochi-toolbar-separator" />

        <div className="mochi-toolbar-group">
          <ToolbarButton
            icon={Search}
            label={t('toolbar.search')}
            shortcut="Mod+F"
            onClick={() => setSearchOpen(true)}
          />
        </div>

        <div className="mochi-toolbar-separator" />

        <div className="mochi-toolbar-group">
          <ToolbarButton
            icon={AlignLeft}
            label={t('toolbar.outdent')}
            shortcut="Shift+Tab"
            onClick={handleOutdent}
          />
          <ToolbarButton
            icon={TextCursorInput}
            label={t('toolbar.indent')}
            shortcut="Tab"
            onClick={handleIndent}
          />
          <ToolbarButton
            icon={Scaling}
            label={t('toolbar.ruler')}
            onClick={() => setRulerVisible(!rulerVisible)}
            active={rulerVisible}
          />
        </div>

        <div className="mochi-toolbar-separator" />

        <div className="mochi-toolbar-group">
          <ToolbarButton
            icon={Columns2}
            label={t('toolbar.splitVertical')}
            shortcut="Mod+\"
            onClick={() => handleSplit('vertical')}
          />
          <ToolbarButton
            icon={Rows2}
            label={t('toolbar.splitHorizontal')}
            onClick={() => handleSplit('horizontal')}
          />
          {isSplit && <ToolbarButton icon={X} label={t('toolbar.closeSplit')} onClick={reset} />}
        </div>

        <div className="mochi-toolbar-separator" />

        <div className="mochi-toolbar-group">
          <ToolbarButton
            icon={BookOpen}
            label={t('toolbar.preview')}
            shortcut="Alt+P"
            onClick={togglePreview}
            active={previewOpen}
          />
          <ToolbarButton
            icon={FileDiff}
            label={t('toolbar.diff')}
            shortcut="Alt+D"
            onClick={toggleDiff}
            active={diffOpen}
          />
        </div>
      </div>

      <Suspense fallback={null}>
        {searchOpen && (
          <SearchDialog
            open={searchOpen}
            onOpenChange={setSearchOpen}
            onSearch={() => {}}
            onReplace={() => {}}
          />
        )}
      </Suspense>
    </>
  );
}
