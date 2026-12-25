'use client';

import { useDeferredValue, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useFileStore } from '@/lib/store/file-store';
import { useEditorInstanceStore } from '@/lib/store/editor-instance-store';
import { renderMarkdown } from '@/lib/utils/editor/markdown';

export const MarkdownPreview = () => {
  const { t } = useTranslation();
  const content = useFileStore(
    (state) => state.files.find((file) => file.id === state.activeFileId)?.content ?? ''
  );
  const deferredContent = useDeferredValue(content);
  const html = useMemo(() => renderMarkdown(deferredContent), [deferredContent]);
  const editorInstance = useEditorInstanceStore((state) => state.editorInstance);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!editorInstance) return;
    const subscription = editorInstance.onDidScrollChange((event) => {
      const container = containerRef.current;
      if (!container || !event.scrollTopChanged) return;
      const editorRange = event.scrollHeight - editorInstance.getLayoutInfo().height;
      if (editorRange <= 0) return;
      container.scrollTop =
        (event.scrollTop / editorRange) * (container.scrollHeight - container.clientHeight);
    });
    return () => subscription.dispose();
  }, [editorInstance]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full overflow-y-auto border-l bg-background px-6 py-4"
      role="region"
      aria-label={t('preview.title')}
    >
      {html ? (
        <div className="mochi-markdown" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <p className="text-sm text-muted-foreground">{t('preview.empty')}</p>
      )}
    </div>
  );
};
