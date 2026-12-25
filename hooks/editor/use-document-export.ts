'use client';

import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useFileStore } from '@/lib/store/file-store';
import { downloadAsFile } from '@/lib/utils';

const loadBuilder = () => import('@/lib/utils/editor/markdown');

export const useDocumentExport = () => {
  const { i18n } = useTranslation();

  const handleExportHtml = useCallback(async () => {
    const file = useFileStore.getState().getActiveFile();
    if (!file) return;
    const { buildHtmlDocument } = await loadBuilder();
    downloadAsFile(
      buildHtmlDocument(file.name, file.content, i18n.language),
      `${file.name.replace(/\.[^.]+$/, '')}.html`,
      'text/html'
    );
  }, [i18n.language]);

  const handlePrint = useCallback(async () => {
    const file = useFileStore.getState().getActiveFile();
    if (!file) return;
    const { buildHtmlDocument } = await loadBuilder();
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden';
    frame.srcdoc = buildHtmlDocument(file.name, file.content, i18n.language);
    frame.onload = () => {
      const target = frame.contentWindow;
      if (!target) return;
      target.onafterprint = () => frame.remove();
      target.focus();
      target.print();
    };
    document.body.append(frame);
  }, [i18n.language]);

  return { handleExportHtml, handlePrint };
};
