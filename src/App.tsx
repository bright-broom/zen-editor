import { useEffect } from 'react';
import { EditorContainer } from '@/components/editor/editor-container';
import { SeoContent } from '@/components/seo/seo-content';
import { RootProvider } from '@/components/providers';
import { ErrorBoundary } from '@/components/layout/error-boundary';
import { useFileStore } from '@/lib/store/file-store';

interface LaunchParams {
  files?: Array<{ getFile: () => Promise<File> }>;
}

interface LaunchQueueWindow extends Window {
  launchQueue?: {
    setConsumer: (consumer: (launchParams: LaunchParams) => void | Promise<void>) => void;
  };
}

const EditorWorkspace = () => {
  const files = useFileStore((state) => state.files);
  const addFile = useFileStore((state) => state.addFile);
  const hasHydrated = useFileStore((state) => state._hasHydrated);

  useEffect(() => {
    if (!hasHydrated || files.length > 0) return;

    addFile({
      name: 'untitled.txt',
      content: '',
      path: '',
      lastModified: Date.now(),
    });
  }, [hasHydrated, files.length, addFile]);

  useEffect(() => {
    if (!hasHydrated) return;

    const params = new URLSearchParams(window.location.search);
    if (params.get('action') === 'new') {
      addFile({
        name: 'untitled.txt',
        content: '',
        path: '',
        lastModified: Date.now(),
      });
      window.history.replaceState({}, '', '/');
    }

    const launchWindow = window as LaunchQueueWindow;
    if (launchWindow.launchQueue) {
      launchWindow.launchQueue.setConsumer(async (launchParams) => {
        if (!launchParams.files || launchParams.files.length === 0) return;
        for (const handle of launchParams.files) {
          try {
            const file = await handle.getFile();
            const content = await file.text();
            addFile({
              name: file.name,
              content,
              path: '',
              lastModified: file.lastModified || Date.now(),
            });
          } catch {
            // Skip unreadable file handles
          }
        }
      });
    }
  }, [hasHydrated, addFile]);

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
