import { useCallback, useMemo, type ElementType } from 'react';
import {
  BookOpen,
  Columns2,
  Command,
  Contrast,
  FileCode2,
  FileDiff,
  FilePlus2,
  FolderOpen,
  Hash,
  IndentDecrease,
  IndentIncrease,
  Leaf,
  PencilLine,
  Printer,
  Redo2,
  Replace,
  Rows2,
  Ruler,
  Save,
  SaveAll,
  Search,
  Settings,
  Share,
  Undo2,
  WrapText,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
import { useTheme } from '@/components/providers/theme-provider';
import { useGlobalKeydown } from '@/hooks/core/use-global-keydown';
import { useDocumentExport } from '@/hooks/editor/use-document-export';
import { useFileOperations } from '@/hooks/editor/use-file-operations';
import { useFileTabs } from '@/hooks/editor/use-file-tabs';
import { stepMatch } from '@/hooks/editor/use-search';
import { useDevice } from '@/hooks/platform/use-device';
import { getActiveEditor } from '@/lib/store/editor-instance-store';
import { useEditorStore } from '@/lib/store/editor-settings-store';
import { useFileStore } from '@/lib/store/file-store';
import { useSearchStore } from '@/lib/store/search-store';
import { useIsSplit } from '@/lib/store/split-view-store';
import { useViewStore } from '@/lib/store/view-store';
import { activateAdjacentFile, closeSplit, splitPane } from '@/lib/store/workspace';
import { matchesShortcut } from '@/lib/utils';

export const COMMAND_CATEGORIES = ['file', 'edit', 'view', 'settings'] as const;

export interface AppCommand {
  id: string;
  label: string;
  icon: ElementType;
  category: (typeof COMMAND_CATEGORIES)[number];
  shortcut?: string;
  isHandledByEditor?: boolean;
  isActive?: boolean;
  run: () => void;
}

export type CommandMap = Record<string, AppCommand>;

const GO_TO_LINE_PREFIX = ':';

const openSearch = (replace: boolean): void => {
  const editor = getActiveEditor();
  const selection = editor?.getSelection();
  const selected =
    editor && selection ? editor.getText().slice(selection.start, selection.end) : '';
  useSearchStore.getState().open({
    query: selected.includes('\n') ? undefined : selected,
    replace: replace || undefined,
  });
};

export const useCommands = (): CommandMap => {
  const { t } = useTranslation();
  const { resolvedTheme, setTheme } = useTheme();
  const { isPhone, usesNativeEditor } = useDevice();
  const { handleNewFile, handleOpen, handleSave, handleSaveAs } = useFileOperations();
  const { handleExportHtml, handlePrint, handleShare, canShare } = useDocumentExport();
  const { closeFiles, renameFile } = useFileTabs();
  const isSplit = useIsSplit();
  const { previewOpen, diffOpen, zenMode } = useViewStore(
    useShallow((state) => ({
      previewOpen: state.previewOpen,
      diffOpen: state.diffOpen,
      zenMode: state.zenMode,
    }))
  );
  const wordWrap = useEditorStore((state) => state.settings.wordWrap);
  const showRuler = useEditorStore((state) => state.settings.showRuler);

  return useMemo(() => {
    const view = useViewStore.getState();
    const { updateSettings } = useEditorStore.getState();
    const withActiveFile = (run: (fileId: string) => void) => () => {
      const { activeFileId } = useFileStore.getState();
      if (activeFileId) run(activeFileId);
    };

    const definitions: Array<Omit<AppCommand, 'label'> | false> = [
      { id: 'newFile', icon: FilePlus2, category: 'file', shortcut: 'Mod+N', run: handleNewFile },
      { id: 'openFile', icon: FolderOpen, category: 'file', shortcut: 'Mod+O', run: handleOpen },
      { id: 'saveFile', icon: Save, category: 'file', shortcut: 'Mod+S', run: handleSave },
      {
        id: 'saveFileAs',
        icon: SaveAll,
        category: 'file',
        shortcut: 'Mod+Shift+S',
        run: handleSaveAs,
      },
      {
        id: 'renameFile',
        icon: PencilLine,
        category: 'file',
        shortcut: 'F2',
        run: withActiveFile(renameFile),
      },
      {
        id: 'closeFile',
        icon: X,
        category: 'file',
        shortcut: 'Mod+W',
        run: withActiveFile((id) => closeFiles([id])),
      },
      canShare && { id: 'share', icon: Share, category: 'file', run: handleShare },
      { id: 'exportHtml', icon: FileCode2, category: 'file', run: handleExportHtml },
      { id: 'print', icon: Printer, category: 'file', run: handlePrint },
      {
        id: 'undo',
        icon: Undo2,
        category: 'edit',
        shortcut: 'Mod+Z',
        isHandledByEditor: true,
        run: () => getActiveEditor()?.undo(),
      },
      {
        id: 'redo',
        icon: Redo2,
        category: 'edit',
        shortcut: 'Mod+Shift+Z',
        isHandledByEditor: true,
        run: () => getActiveEditor()?.redo(),
      },
      {
        id: 'find',
        icon: Search,
        category: 'edit',
        shortcut: 'Mod+F',
        run: () => openSearch(false),
      },
      {
        id: 'replace',
        icon: Replace,
        category: 'edit',
        shortcut: 'Mod+H',
        run: () => openSearch(true),
      },
      {
        id: 'goToLine',
        icon: Hash,
        category: 'edit',
        shortcut: 'Mod+G',
        run: () => view.openPanel('commands', GO_TO_LINE_PREFIX),
      },
      {
        id: 'indent',
        icon: IndentIncrease,
        category: 'edit',
        shortcut: 'Tab',
        isHandledByEditor: true,
        run: () => getActiveEditor()?.indent(),
      },
      {
        id: 'outdent',
        icon: IndentDecrease,
        category: 'edit',
        shortcut: 'Shift+Tab',
        isHandledByEditor: true,
        run: () => getActiveEditor()?.outdent(),
      },
      {
        id: 'togglePreview',
        icon: BookOpen,
        category: 'view',
        shortcut: 'Alt+P',
        isActive: previewOpen,
        run: view.togglePreview,
      },
      {
        id: 'toggleDiff',
        icon: FileDiff,
        category: 'view',
        shortcut: 'Alt+D',
        isActive: diffOpen,
        run: view.toggleDiff,
      },
      {
        id: 'toggleZenMode',
        icon: Leaf,
        category: 'view',
        shortcut: 'Alt+Z',
        isActive: zenMode,
        run: view.toggleZenMode,
      },
      !isPhone && {
        id: 'splitVertical',
        icon: Columns2,
        category: 'view',
        shortcut: 'Mod+\\',
        run: () => splitPane('vertical'),
      },
      !isPhone && {
        id: 'splitHorizontal',
        icon: Rows2,
        category: 'view',
        run: () => splitPane('horizontal'),
      },
      isSplit && {
        id: 'closeSplit',
        icon: X,
        category: 'view',
        shortcut: 'Mod+Shift+\\',
        run: closeSplit,
      },
      {
        id: 'toggleWordWrap',
        icon: WrapText,
        category: 'view',
        isActive: wordWrap,
        run: () => updateSettings({ wordWrap: !wordWrap }),
      },
      !isPhone &&
        !usesNativeEditor && {
          id: 'toggleRuler',
          icon: Ruler,
          category: 'view',
          isActive: showRuler,
          run: () => updateSettings({ showRuler: !showRuler }),
        },
      {
        id: 'toggleTheme',
        icon: Contrast,
        category: 'view',
        run: () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark'),
      },
      {
        id: 'openSettings',
        icon: Settings,
        category: 'settings',
        shortcut: 'Mod+,',
        run: () => view.openPanel('settings'),
      },
      {
        id: 'openCommands',
        icon: Command,
        category: 'settings',
        shortcut: 'Mod+P',
        run: () => view.openPanel('commands'),
      },
    ];

    return Object.fromEntries(
      definitions
        .filter((definition) => definition !== false)
        .map((definition) => [
          definition.id,
          { ...definition, label: t(`commands.${definition.id}`) },
        ])
    );
  }, [
    t,
    resolvedTheme,
    setTheme,
    isPhone,
    usesNativeEditor,
    handleNewFile,
    handleOpen,
    handleSave,
    handleSaveAs,
    handleExportHtml,
    handlePrint,
    handleShare,
    canShare,
    closeFiles,
    renameFile,
    isSplit,
    previewOpen,
    diffOpen,
    zenMode,
    wordWrap,
    showRuler,
  ]);
};

export const useCommandShortcuts = (commands: CommandMap): void => {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const extras: Array<[string, () => void]> = [
        ['Ctrl+Tab', () => activateAdjacentFile(1)],
        ['Ctrl+Shift+Tab', () => activateAdjacentFile(-1)],
        ['F1', commands.openCommands.run],
        ['Mod+Alt+F', commands.replace.run],
        ['F3', () => stepMatch(1)],
        ['Shift+F3', () => stepMatch(-1)],
      ];
      const command = Object.values(commands).find(
        ({ shortcut, isHandledByEditor }) =>
          shortcut && !isHandledByEditor && matchesShortcut(event, shortcut)
      );
      const run = command?.run ?? extras.find(([keys]) => matchesShortcut(event, keys))?.[1];
      if (!run) return;
      event.preventDefault();
      run();
    },
    [commands]
  );
  useGlobalKeydown({ handler: handleKeyDown });
};
