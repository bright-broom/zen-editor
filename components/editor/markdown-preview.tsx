import { useDeferredValue, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useActiveEditor } from '@/lib/store/editor-instance-store';
import { useFileStore } from '@/lib/store/file-store';
import { renderMarkdown } from '@/lib/utils/editor/markdown';

export const MarkdownPreview = () => {
  const { t } = useTranslation();
  const content = useFileStore((state) => state.getActiveFile()?.content ?? '');
  const deferredContent = useDeferredValue(content);
  const html = useMemo(() => renderMarkdown(deferredContent), [deferredContent]);
  const editor = useActiveEditor();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(
    () =>
      editor?.onScroll((ratio) => {
        const container = containerRef.current;
        if (!container) return;
        container.scrollTop = ratio * (container.scrollHeight - container.clientHeight);
      }),
    [editor]
  );

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={t('preview.title')}
      className="h-full overflow-y-auto overscroll-contain bg-background px-5 py-6 sm:px-8"
    >
      {html ? (
        <div className="markdown" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <p className="text-sm text-muted-foreground">{t('preview.empty')}</p>
      )}
    </div>
  );
};
