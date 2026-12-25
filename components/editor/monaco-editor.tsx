import { useEffect, useRef, useState } from 'react';
import type { editor } from 'monaco-editor';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/components/providers/theme-provider';
import { ColumnRuler } from '@/components/editor/column-ruler';
import { createMonacoAdapter } from '@/lib/monaco/adapter';
import { highlightFullWidthSpaces } from '@/lib/monaco/fullwidth-spaces';
import { getFileModel, getModelFileId } from '@/lib/monaco/models';
import { getEditorOptions } from '@/lib/monaco/options';
import { monaco } from '@/lib/monaco/setup';
import { getMonacoThemeName } from '@/lib/monaco/themes';
import { getLanguage } from '@/lib/editor/language';
import { useEditorInstanceStore } from '@/lib/store/editor-instance-store';
import { useEditorStore } from '@/lib/store/editor-settings-store';
import { useFileStore } from '@/lib/store/file-store';
import { focusPane } from '@/lib/store/workspace';
import { shouldFocusEditor } from '@/lib/editor/focus';

interface MonacoEditorProps {
  paneId: string;
  fileId: string;
  isActive: boolean;
}

const viewStates = new Map<string, editor.ICodeEditorViewState | null>();

const readStatus = (instance: editor.IStandaloneCodeEditor) => {
  const model = instance.getModel();
  const position = instance.getPosition();
  if (!model || !position) return null;
  const lineCount = model.getLineCount();
  return {
    line: position.lineNumber,
    column: position.column,
    lineCount,
    charCount: model.getValueLength() - (lineCount - 1),
    selectedCount: (instance.getSelections() ?? []).reduce(
      (total, selection) => total + model.getValueInRange(selection).replace(/\n/g, '').length,
      0
    ),
  };
};

export const MonacoEditor = ({ paneId, fileId, isActive }: MonacoEditorProps) => {
  const { i18n, t } = useTranslation();
  const hostRef = useRef<HTMLDivElement>(null);
  const [instance, setInstance] = useState<editor.IStandaloneCodeEditor | null>(null);
  const settings = useEditorStore((state) => state.settings);
  const { resolvedTheme } = useTheme();
  const fileName = useFileStore((state) => state.files.find((file) => file.id === fileId)?.name);
  const revision = useFileStore(
    (state) => state.files.find((file) => file.id === fileId)?.revision ?? 0
  );
  const settingsRef = useRef(settings);

  useEffect(() => {
    if (!hostRef.current) return;
    const created = monaco.editor.create(hostRef.current, {
      ...getEditorOptions(settingsRef.current),
      model: null,
    });
    const unregister = useEditorInstanceStore
      .getState()
      .registerEditor(paneId, createMonacoAdapter(monaco, created));
    created.onDidFocusEditorText(() => focusPane(paneId));
    created.onDidChangeModelContent(() => {
      const model = created.getModel();
      if (model) useFileStore.getState().updateFile(getModelFileId(model), model.getValue());
    });
    setInstance(created);
    return () => {
      const model = created.getModel();
      if (model) viewStates.set(`${paneId}:${getModelFileId(model)}`, created.saveViewState());
      unregister();
      created.dispose();
    };
  }, [paneId]);

  useEffect(() => {
    instance?.updateOptions(getEditorOptions(settings));
  }, [instance, settings]);

  useEffect(() => {
    monaco.editor.setTheme(getMonacoThemeName(settings.theme, resolvedTheme));
  }, [settings.theme, resolvedTheme]);

  useEffect(() => {
    if (!instance) return;
    useFileStore.getState().flushUpdates();
    const file = useFileStore.getState().files.find((candidate) => candidate.id === fileId);
    if (!file) return;
    const key = `${paneId}:${fileId}`;
    instance.setModel(getFileModel(monaco, file));
    instance.restoreViewState(viewStates.get(key) ?? null);
    return () => {
      if (instance.getModel()) viewStates.set(key, instance.saveViewState());
    };
  }, [instance, paneId, fileId, revision]);

  useEffect(() => {
    if (instance && isActive && shouldFocusEditor()) instance.focus();
  }, [instance, isActive, fileId]);

  useEffect(() => {
    const model = instance?.getModel();
    if (model) monaco.editor.setModelLanguage(model, getLanguage(fileName));
  }, [instance, fileId, fileName]);

  useEffect(() => {
    if (!instance || !isActive) return;
    let frame = 0;
    const report = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const status = readStatus(instance);
        if (status) useEditorInstanceStore.getState().setStatus(status);
      });
    };
    report();
    const subscriptions = [
      instance.onDidChangeCursorSelection(report),
      instance.onDidChangeModelContent(report),
      instance.onDidChangeModel(report),
    ];
    return () => {
      cancelAnimationFrame(frame);
      subscriptions.forEach((subscription) => subscription.dispose());
    };
  }, [instance, isActive]);

  useEffect(() => {
    if (!instance) return;
    return highlightFullWidthSpaces(
      instance,
      settings.showFullWidthSpace,
      t('editor.fullWidthSpace')
    );
  }, [instance, settings.showFullWidthSpace, t, i18n.language]);

  return (
    <div className="flex h-full flex-col bg-background">
      {settings.showRuler && instance && <ColumnRuler instance={instance} />}
      <div ref={hostRef} className="min-h-0 flex-1" />
    </div>
  );
};
