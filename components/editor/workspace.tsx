import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
import { CommandPalette } from '@/components/editor/command-palette';
import { SearchBar } from '@/components/editor/search-bar';
import { SplitPane } from '@/components/editor/split-pane';
import { StatusBar } from '@/components/editor/status-bar';
import { TabStrip } from '@/components/editor/tab-strip';
import { Toolbar } from '@/components/editor/toolbar';
import { ZenExit } from '@/components/editor/zen-exit';
import { FileSheet } from '@/components/mobile/file-sheet';
import { MobileActionBar } from '@/components/mobile/mobile-action-bar';
import { MobileKeyboardBar } from '@/components/mobile/mobile-keyboard-bar';
import { MobileTopBar } from '@/components/mobile/mobile-top-bar';
import { InstallBanner } from '@/components/pwa/install-banner';
import { useNativeApp } from '@/hooks/platform/use-native-app';
import { isNativeApp } from '@/lib/native/platform';
import { useCommands, useCommandShortcuts } from '@/hooks/editor/use-commands';
import { useFileDrop } from '@/hooks/editor/use-file-drop';
import { useDevice } from '@/hooks/platform/use-device';
import { useViewport } from '@/hooks/platform/use-viewport';
import { useSearchStore } from '@/lib/store/search-store';
import { useSplitViewStore } from '@/lib/store/split-view-store';
import { useViewStore } from '@/lib/store/view-store';
import { cn } from '@/lib/utils';

const SettingsPanel = lazy(() =>
  import('@/components/settings/settings-panel').then((module) => ({
    default: module.SettingsPanel,
  }))
);
const MarkdownPreview = lazy(() =>
  import('@/components/editor/markdown-preview').then((module) => ({
    default: module.MarkdownPreview,
  }))
);
const DiffView = lazy(() =>
  import('@/components/editor/diff-view').then((module) => ({ default: module.DiffView }))
);

export const Workspace = () => {
  const { t } = useTranslation();
  const { isPhone } = useDevice();
  const { isKeyboardOpen } = useViewport(isPhone || isNativeApp);
  const root = useSplitViewStore((state) => state.root);
  const isSearchOpen = useSearchStore((state) => state.isOpen);
  const { previewOpen, diffOpen, zenMode, panel } = useViewStore(
    useShallow((state) => ({
      previewOpen: state.previewOpen,
      diffOpen: state.diffOpen,
      zenMode: state.zenMode,
      panel: state.panel,
    }))
  );
  const { isDropTarget, dropHandlers } = useFileDrop();
  const commands = useCommands();
  useCommandShortcuts(commands);
  useNativeApp();

  const showDesktopChrome = !isPhone && !zenMode;
  const showMobileChrome = isPhone && !zenMode;
  const isPreviewOnly = isPhone && previewOpen;

  return (
    <div className="app-shell flex w-full flex-col overflow-hidden bg-muted" {...dropHandlers}>
      {showDesktopChrome && (
        <header className="shrink-0 pt-[env(safe-area-inset-top)]">
          <TabStrip newFile={commands.newFile} />
          <Toolbar commands={commands} />
        </header>
      )}
      {showMobileChrome && <MobileTopBar commands={commands} />}
      {isSearchOpen && <SearchBar />}

      <main
        id="main-content"
        aria-label={t('accessibility.mainEditor')}
        className="relative flex min-h-0 flex-1 bg-background"
      >
        <div
          className={cn(
            'min-h-0 min-w-0 flex-1',
            zenMode && 'mx-auto max-w-4xl pt-[max(env(safe-area-inset-top),1.5rem)]',
            isPreviewOnly && 'hidden'
          )}
        >
          <SplitPane node={root} />
        </div>
        {previewOpen && (
          <div className={cn('min-h-0 min-w-0 flex-1', !isPhone && 'border-l')}>
            <Suspense fallback={null}>
              <MarkdownPreview />
            </Suspense>
          </div>
        )}
        {diffOpen && (
          <Suspense fallback={null}>
            <DiffView />
          </Suspense>
        )}
      </main>

      {!isKeyboardOpen && !zenMode && <InstallBanner />}
      {showDesktopChrome && (
        <div className={cn('shrink-0', !isKeyboardOpen && 'pb-[env(safe-area-inset-bottom)]')}>
          <StatusBar goToLine={commands.goToLine} />
        </div>
      )}
      {zenMode && !isKeyboardOpen && <ZenExit />}
      {showMobileChrome && !isKeyboardOpen && <MobileActionBar commands={commands} />}
      {(isPhone || isNativeApp) && isKeyboardOpen && !isSearchOpen && !panel && (
        <MobileKeyboardBar commands={commands} />
      )}

      {isDropTarget && (
        <div className="pointer-events-none absolute inset-2 z-50 flex items-center justify-center rounded-xl border-2 border-dashed border-primary bg-background/90 text-base font-bold">
          {t('file.dropToOpen')}
        </div>
      )}
      {panel === 'files' && <FileSheet commands={commands} />}
      {panel === 'commands' && <CommandPalette commands={commands} />}
      <Suspense fallback={null}>{panel === 'settings' && <SettingsPanel />}</Suspense>
    </div>
  );
};
