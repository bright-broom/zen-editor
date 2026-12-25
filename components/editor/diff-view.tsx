'use client';

import '@/lib/monaco/setup';
import { useEffect, useMemo, useState } from 'react';
import { DiffEditor } from '@monaco-editor/react';
import { useTranslation } from 'react-i18next';
import { CloseButton } from '@/components/ui/close-button';
import { useFileStore } from '@/lib/store/file-store';
import { useViewStore } from '@/lib/store/view-store';
import { useMonacoTheme } from '@/hooks/editor/use-monaco-theme';
import { useEditorOptions } from '@/hooks/editor/use-editor-options';
import { useGlobalKeydown } from '@/hooks/core/use-global-keydown';
import { getLanguageFromFilename } from '@/lib/config';

const SAVED_VERSION = 'saved';

export const DiffView = () => {
  const { t } = useTranslation();
  const files = useFileStore((state) => state.files);
  const activeFileId = useFileStore((state) => state.activeFileId);
  const closeDiff = useViewStore((state) => state.closeDiff);
  const { monacoThemeName, handleBeforeMount } = useMonacoTheme();
  const { editorOptions } = useEditorOptions();
  const [baseId, setBaseId] = useState(SAVED_VERSION);

  const activeFile = files.find((file) => file.id === activeFileId);
  const others = files.filter((file) => file.id !== activeFileId);
  const base = others.find((file) => file.id === baseId);
  const original = base ? base.content : (activeFile?.originalContent ?? '');
  const language = getLanguageFromFilename(activeFile?.name ?? null);

  useEffect(() => setBaseId(SAVED_VERSION), [activeFileId]);

  useGlobalKeydown({
    handler: (event) => {
      if (event.key === 'Escape') closeDiff();
    },
  });

  const options = useMemo(
    () => ({
      ...editorOptions,
      readOnly: true,
      originalEditable: false,
      renderSideBySide: true,
      renderWhitespace: 'none' as const,
      padding: undefined,
    }),
    [editorOptions]
  );

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-background">
      <div className="flex items-center gap-3 border-b px-3 py-1.5 text-xs">
        <label htmlFor="diff-base" className="text-muted-foreground">
          {t('diff.compareWith')}
        </label>
        <select
          id="diff-base"
          value={base ? baseId : SAVED_VERSION}
          onChange={(event) => setBaseId(event.target.value)}
          className="max-w-[240px] rounded border bg-background px-2 py-1"
        >
          <option value={SAVED_VERSION}>{t('diff.savedVersion')}</option>
          {others.map((file) => (
            <option key={file.id} value={file.id}>
              {file.name}
            </option>
          ))}
        </select>
        <span className="truncate">→ {activeFile?.name}</span>
        {original === activeFile?.content && (
          <span className="text-muted-foreground">{t('diff.identical')}</span>
        )}
        <CloseButton onClick={closeDiff} className="ml-auto" aria-label={t('diff.close')} />
      </div>
      <div className="min-h-0 flex-1">
        <DiffEditor
          original={original}
          modified={activeFile?.content ?? ''}
          language={language}
          theme={monacoThemeName}
          beforeMount={handleBeforeMount}
          options={options}
          originalModelPath="inmemory://zen-diff/original"
          modifiedModelPath="inmemory://zen-diff/modified"
          keepCurrentOriginalModel
          keepCurrentModifiedModel
          loading={<div className="p-4 text-center">{t('editor.loading')}</div>}
        />
      </div>
    </div>
  );
};
