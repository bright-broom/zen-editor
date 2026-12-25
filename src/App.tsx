import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { EditorContainer } from '@/components/editor/editor-container';
import { SeoContent } from '@/components/seo/seo-content';
import { RootProvider } from '@/components/providers';
import { ErrorBoundary } from '@/components/layout/error-boundary';
import { ToastAction } from '@/components/ui/toast';
import { useToast } from '@/components/ui/use-toast';
import { useAutoSave } from '@/hooks/editor/use-auto-save';
import { useFileOperations } from '@/hooks/editor/use-file-operations';
import { useFileStore } from '@/lib/store/file-store';
import type { EditorFileHandle } from '@/lib/utils/editor/file-handles';

const TOASTER_READY_DELAY_MS = 300;

interface LaunchParams {
  files?: EditorFileHandle[];
}

interface LaunchQueueWindow extends Window {
  launchQueue?: {
    setConsumer: (consumer: (launchParams: LaunchParams) => void | Promise<void>) => void;
  };
}

const EditorWorkspace = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const isEmpty = useFileStore((state) => state.files.length === 0);
  const hasHydrated = useFileStore((state) => state._hasHydrated);
  const { handleNewFile, handleOpen, openHandles } = useFileOperations();
  useAutoSave();

  useEffect(() => {
    if (hasHydrated && isEmpty) handleNewFile();
  }, [hasHydrated, isEmpty, handleNewFile]);

  useEffect(() => {
    if (!hasHydrated) return;

    const action = new URLSearchParams(window.location.search).get('action');
    if (action) window.history.replaceState({}, '', '/');
    if (action === 'new' && useFileStore.getState().getActiveFile()?.content) handleNewFile();
    if (action !== 'open') return;
    const timer = setTimeout(
      () =>
        toast({
          title: t('commandPalette.actions.openFile'),
          action: (
            <ToastAction altText={t('file.choose')} onClick={handleOpen}>
              {t('file.choose')}
            </ToastAction>
          ),
        }),
      TOASTER_READY_DELAY_MS
    );
    return () => clearTimeout(timer);
  }, [hasHydrated, handleNewFile, handleOpen, t, toast]);

  useEffect(() => {
    if (!hasHydrated) return;
    (window as LaunchQueueWindow).launchQueue?.setConsumer(async ({ files }) => {
      if (files && files.length > 0) await openHandles(files);
    });
  }, [hasHydrated, openHandles]);

  return (
    <main id="main-content" className="h-full w-full max-w-full flex flex-col overflow-hidden">
      <EditorContainer />
      <SeoContent />
    </main>
  );
};

export const App = () => (
  <ErrorBoundary>
    <RootProvider>
      <EditorWorkspace />
    </RootProvider>
  </ErrorBoundary>
);
