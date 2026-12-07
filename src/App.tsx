import { useEffect } from 'react';
import { EditorContainer } from '@/components/editor/editor-container';
import { SeoContent } from '@/components/seo/seo-content';
import { RootProvider } from '@/components/providers';
import { ErrorBoundary } from '@/components/layout/error-boundary';
import { useFileStore } from '@/lib/store/file-store';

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
