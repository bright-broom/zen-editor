import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Workspace } from '@/components/editor/workspace';
import { ErrorBoundary } from '@/components/layout/error-boundary';
import { RootProvider } from '@/components/providers/root-provider';
import { isNativeApp } from '@/lib/native/platform';
import { SeoContent } from '@/components/seo/seo-content';
import { ToastAction } from '@/components/ui/toast';
import { toast } from '@/components/ui/use-toast';
import { useAutoSave } from '@/hooks/editor/use-auto-save';
import { useFileOperations } from '@/hooks/editor/use-file-operations';
import { createNativeHandle, Documents } from '@/lib/native/documents';
import { useFileStore } from '@/lib/store/file-store';
import { startSession } from '@/lib/store/session';
import type { EditorFileHandle } from '@/lib/utils/editor/file-handles';

interface LaunchQueueWindow extends Window {
  launchQueue?: {
    setConsumer: (consumer: (params: { files?: EditorFileHandle[] }) => void) => void;
  };
}

const EditorApp = () => {
  const { t } = useTranslation();
  const isEmpty = useFileStore((state) => state.files.length === 0);
  const isHydrated = useFileStore((state) => state.isHydrated);
  const { handleNewFile, handleOpen, openHandles } = useFileOperations();
  useAutoSave();

  useEffect(() => {
    void startSession({
      onSaveError: () =>
        toast({
          title: t('session.saveFailed'),
          description: t('session.saveFailedDescription'),
          variant: 'destructive',
          duration: Infinity,
        }),
      onSecondaryWindow: () =>
        toast({
          title: t('session.secondaryWindow'),
          description: t('session.secondaryWindowDescription'),
          duration: 8000,
        }),
    });
  }, [t]);

  useEffect(() => {
    if (isHydrated && isEmpty) handleNewFile();
  }, [isHydrated, isEmpty, handleNewFile]);

  useEffect(() => {
    if (!isHydrated) return;
    const action = new URLSearchParams(window.location.search).get('action');
    if (action) window.history.replaceState({}, '', '/');
    if (action === 'new' && useFileStore.getState().getActiveFile()?.content) handleNewFile();
    if (action !== 'open') return;
    toast({
      title: t('commands.openFile'),
      duration: Infinity,
      action: (
        <ToastAction altText={t('file.choose')} onClick={() => void handleOpen()}>
          {t('file.choose')}
        </ToastAction>
      ),
    });
  }, [isHydrated, handleNewFile, handleOpen, t]);

  useEffect(() => {
    if (!isHydrated) return;
    (window as LaunchQueueWindow).launchQueue?.setConsumer(({ files }) => {
      if (files?.length) void openHandles(files);
    });
  }, [isHydrated, openHandles]);

  useEffect(() => {
    if (!isHydrated || !isNativeApp) return;
    const listener = Documents.addListener('filesOpened', ({ files }) => {
      void openHandles(files.map(createNativeHandle));
    });
    return () => void listener.then((handle) => handle.remove());
  }, [isHydrated, openHandles]);

  return (
    <>
      <Workspace />
      {!isNativeApp && <SeoContent />}
    </>
  );
};

export const App = () => (
  <ErrorBoundary>
    <RootProvider>
      <EditorApp />
    </RootProvider>
  </ErrorBoundary>
);
