import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useFileStore, type FileData } from '@/lib/store/file-store';
import { downloadAsFile } from '@/lib/utils';

const getCurrentFile = (): FileData | undefined => {
  useFileStore.getState().flushUpdates();
  return useFileStore.getState().getActiveFile();
};

const buildDocument = async (file: FileData, language: string): Promise<string> => {
  const { buildHtmlDocument } = await import('@/lib/utils/editor/markdown');
  return buildHtmlDocument(file.name, file.content, language);
};

const createShareData = (file: Pick<FileData, 'name' | 'content'>): ShareData => ({
  files: [new File([file.content], file.name, { type: 'text/plain' })],
});

const canShareFiles = (): boolean =>
  typeof navigator !== 'undefined' &&
  !!navigator.canShare?.(createShareData({ name: 'memo.txt', content: 'memo' }));

export const useDocumentExport = () => {
  const { i18n } = useTranslation();
  const { language } = i18n;

  return useMemo(
    () => ({
      canShare: canShareFiles(),

      handleShare: async () => {
        const file = getCurrentFile();
        if (!file) return;
        const data = createShareData(file);
        const isShareable = navigator.canShare(data);
        await navigator
          .share(isShareable ? data : { title: file.name, text: file.content })
          .catch(() => {});
      },

      handleExportHtml: async () => {
        const file = getCurrentFile();
        if (!file) return;
        downloadAsFile(
          await buildDocument(file, language),
          `${file.name.replace(/\.[^.]+$/, '')}.html`,
          'text/html'
        );
      },

      handlePrint: async () => {
        const file = getCurrentFile();
        if (!file) return;
        const frame = document.createElement('iframe');
        frame.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden';
        frame.srcdoc = await buildDocument(file, language);
        frame.onload = () => {
          const target = frame.contentWindow;
          if (!target) return;
          target.onafterprint = () => frame.remove();
          target.focus();
          target.print();
        };
        document.body.append(frame);
      },
    }),
    [language]
  );
};
