import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { editor } from 'monaco-editor';
import { useTheme } from '@/components/providers/theme-provider';
import { IconButton } from '@/components/ui/icon-button';
import { useGlobalKeydown } from '@/hooks/core/use-global-keydown';
import { useDevice } from '@/hooks/platform/use-device';
import { getLanguage } from '@/lib/editor/language';
import { getEditorOptions } from '@/lib/monaco/options';
import { monaco } from '@/lib/monaco/setup';
import { getMonacoThemeName } from '@/lib/monaco/themes';
import { useEditorStore } from '@/lib/store/editor-settings-store';
import { useFileStore } from '@/lib/store/file-store';
import { useViewStore } from '@/lib/store/view-store';

const SAVED_VERSION = 'saved';

export const DiffView = () => {
  const { t } = useTranslation();
  const { isPhone } = useDevice();
  const { resolvedTheme } = useTheme();
  const hostRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<editor.IStandaloneDiffEditor | null>(null);
  const settings = useEditorStore((state) => state.settings);
  const files = useFileStore((state) => state.files);
  const activeFileId = useFileStore((state) => state.activeFileId);
  const closeDiff = useViewStore((state) => state.closeDiff);
  const [baseId, setBaseId] = useState(SAVED_VERSION);
  const [initialSettings] = useState(settings);

  const activeFile = files.find((file) => file.id === activeFileId);
  const others = files.filter((file) => file.id !== activeFileId);
  const base = others.find((file) => file.id === baseId);
  const original = base ? base.content : (activeFile?.originalContent ?? '');
  const modified = activeFile?.content ?? '';
  const language = getLanguage(activeFile?.name);

  useEffect(() => {
    if (!hostRef.current) return;
    const created = monaco.editor.createDiffEditor(hostRef.current, {
      ...getEditorOptions(initialSettings),
      readOnly: true,
      originalEditable: false,
      renderWhitespace: 'none',
    });
    editorRef.current = created;
    return () => {
      const model = created.getModel();
      created.dispose();
      model?.original.dispose();
      model?.modified.dispose();
    };
  }, [initialSettings]);

  useEffect(() => {
    const instance = editorRef.current;
    if (!instance) return;
    const previous = instance.getModel();
    instance.setModel({
      original: monaco.editor.createModel(original, language),
      modified: monaco.editor.createModel(modified, language),
    });
    previous?.original.dispose();
    previous?.modified.dispose();
  }, [original, modified, language]);

  useEffect(() => {
    monaco.editor.setTheme(getMonacoThemeName(settings.theme, resolvedTheme));
  }, [settings.theme, resolvedTheme]);

  useGlobalKeydown({
    handler: useCallback(
      (event: KeyboardEvent) => {
        if (event.key === 'Escape') closeDiff();
      },
      [closeDiff]
    ),
  });

  return (
    <div data-keep-focus className="absolute inset-0 z-20 flex flex-col bg-background">
      <div className="flex shrink-0 items-center gap-2 border-b bg-muted px-3 py-1.5 text-[0.8125rem]">
        <label htmlFor="diff-base" className="shrink-0 text-muted-foreground">
          {t('diff.compareWith')}
        </label>
        <select
          id="diff-base"
          value={base ? baseId : SAVED_VERSION}
          onChange={(event) => setBaseId(event.target.value)}
          className="h-8 min-w-0 max-w-60 rounded-md border border-input bg-background px-2"
        >
          <option value={SAVED_VERSION}>{t('diff.savedVersion')}</option>
          {others.map((file) => (
            <option key={file.id} value={file.id}>
              {file.name}
            </option>
          ))}
        </select>
        <span className="min-w-0 flex-1 truncate text-muted-foreground">
          {original === modified ? t('diff.identical') : activeFile?.name}
        </span>
        <IconButton
          icon={X}
          label={t('diff.close')}
          size={isPhone ? 'touch' : 'md'}
          onClick={closeDiff}
          className="-my-1.5"
        />
      </div>
      <div ref={hostRef} className="min-h-0 flex-1" />
    </div>
  );
};
