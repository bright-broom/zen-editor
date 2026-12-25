'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import '@/lib/monaco/setup';
import { Editor } from '@monaco-editor/react';
import type { OnMount } from '@monaco-editor/react';
import { useFileStore } from '@/lib/store/file-store';
import { useEditorInstanceStore } from '@/lib/store/editor-instance-store';
import { useViewStore } from '@/lib/store/view-store';
import { useSearchStore } from '@/lib/store/search-store';
import type { editor } from 'monaco-editor';
import { getLanguageFromFilename, resolveFontFamily } from '@/lib/config';
import { useEditorOptions } from '@/hooks/editor/use-editor-options';
import { useMonacoTheme } from '@/hooks/editor/use-monaco-theme';
import { useFullWidthSpace } from '@/hooks/editor/use-fullwidth-space';
import { getModelPath } from '@/lib/monaco/model-path';

type Monaco = typeof import('monaco-editor');

interface MonacoEditorProps {
  fileId?: string | null;
  isSecondary?: boolean;
}

export function MonacoEditor({ fileId, isSecondary = false }: MonacoEditorProps) {
  const { t } = useTranslation();
  // 単一セレクタで必要なファイルのみを取得（不要な再レンダーを防止）
  const activeFile = useFileStore(
    useCallback(
      (state) => {
        const targetId = fileId || state.activeFileId;
        return state.files.find((f) => f.id === targetId);
      },
      [fileId]
    )
  );

  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const currentFileIdRef = useRef<string | null>(null);
  const disposablesRef = useRef<{ dispose: () => void }[]>([]);

  const { editorOptions, settings } = useEditorOptions();
  const {
    mounted,
    resolvedTheme,
    monacoThemeName,
    isDarkTheme,
    handleBeforeMount,
    applyEditorTheme,
  } = useMonacoTheme();
  const { updateDecorations, cleanup: cleanupFullWidthSpace } = useFullWidthSpace({
    editorRef,
    monacoRef,
  });

  if (activeFile) {
    currentFileIdRef.current = activeFile.id;
  } else {
    currentFileIdRef.current = null;
  }

  const languageMode = getLanguageFromFilename(activeFile?.name || null);

  useEffect(() => {
    return () => {
      disposablesRef.current.forEach((d) => d.dispose());
      disposablesRef.current = [];
      cleanupFullWidthSpace();

      const { setEditorInstance, setSecondaryEditorInstance } = useEditorInstanceStore.getState();
      if (isSecondary) {
        setSecondaryEditorInstance(null);
      } else {
        setEditorInstance(null);
      }

      editorRef.current = null;
      monacoRef.current = null;
    };
  }, [isSecondary, cleanupFullWidthSpace]);

  const handleChange = useCallback((value: string | undefined) => {
    const id = currentFileIdRef.current;
    if (id && value !== undefined) {
      useFileStore.getState().updateFile(id, value);
    }
  }, []);

  const handleEditorDidMount: OnMount = useCallback(
    (editor, monaco) => {
      editorRef.current = editor;
      monacoRef.current = monaco as Monaco;

      const { setEditorInstance, setSecondaryEditorInstance, updateStatusInfo } =
        useEditorInstanceStore.getState();

      if (isSecondary) {
        setSecondaryEditorInstance(editor);
      } else {
        setEditorInstance(editor);
      }

      applyEditorTheme(monaco as Monaco, editor, settings.theme, isDarkTheme);

      const updateModelInfo = () => {
        const model = editor.getModel();
        if (!model) return;
        const lineCount = model.getLineCount();
        useEditorInstanceStore.getState().updateStatusInfo({
          lineCount,
          charCount: model.getValueLength() - (lineCount - 1) * model.getEOL().length,
          language: model.getLanguageId(),
        });
      };

      const selectionDisposable = editor.onDidChangeCursorSelection(() => {
        const model = editor.getModel();
        if (!model) return;
        const selectedCount = (editor.getSelections() ?? []).reduce(
          (total, selection) =>
            total + model.getValueInRange(selection).replace(/\r?\n/g, '').length,
          0
        );
        useEditorInstanceStore.getState().updateStatusInfo({ selectedCount });
      });

      const cursorDisposable = editor.onDidChangeCursorPosition(() => {
        const position = editor.getPosition();
        if (position) {
          useEditorInstanceStore.getState().updateStatusInfo({
            cursorLine: position.lineNumber,
            cursorColumn: position.column,
          });
        }
      });

      const contentDisposable = editor.onDidChangeModelContent(() => {
        updateModelInfo();
        updateDecorations();
      });

      const modelDisposable = editor.onDidChangeModel(() => {
        updateModelInfo();
        updateDecorations();
      });

      const languageDisposable = editor.onDidChangeModelLanguage(updateModelInfo);

      disposablesRef.current = [
        cursorDisposable,
        selectionDisposable,
        contentDisposable,
        modelDisposable,
        languageDisposable,
      ];

      const position = editor.getPosition();
      if (position) {
        updateStatusInfo({ cursorLine: position.lineNumber, cursorColumn: position.column });
      }
      updateModelInfo();

      if (monaco.KeyMod && monaco.KeyCode) {
        editor.addCommand(monaco.KeyMod.Alt | monaco.KeyCode.KeyP, () =>
          useViewStore.getState().togglePreview()
        );
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyF, () => {
          const { setIsOpen, setSearchTerm } = useSearchStore.getState();
          setIsOpen(true);
          const selection = editor.getSelection();
          if (selection && !selection.isEmpty()) {
            const selectedText = editor.getModel()?.getValueInRange(selection);
            if (selectedText) {
              setSearchTerm(selectedText);
            }
          }
        });
      }

      updateDecorations();
    },
    [settings.theme, isDarkTheme, isSecondary, updateDecorations, applyEditorTheme]
  );

  useEffect(() => {
    if (!editorRef.current || !monacoRef.current) return;
    applyEditorTheme(monacoRef.current, editorRef.current, settings.theme, isDarkTheme);
  }, [settings.theme, resolvedTheme, applyEditorTheme, isDarkTheme]);

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.updateOptions({
        fontSize: settings.fontSize,
        fontFamily: resolveFontFamily(settings.fontFamily),
        lineHeight: settings.lineHeight,
        tabSize: settings.tabSize,
        wordWrap: settings.wordWrap ? 'on' : 'off',
        lineNumbers: settings.showLineNumbers ? 'on' : 'off',
        renderWhitespace: settings.showWhitespace,
      });
      updateDecorations();
    }
  }, [
    settings.fontSize,
    settings.fontFamily,
    settings.lineHeight,
    settings.tabSize,
    settings.wordWrap,
    settings.showLineNumbers,
    settings.showWhitespace,
    settings.showFullWidthSpace,
    updateDecorations,
  ]);

  useEffect(() => {
    if (editorRef.current && activeFile && monacoRef.current) {
      const model = editorRef.current.getModel();
      if (model && monacoRef.current.editor) {
        monacoRef.current.editor.setModelLanguage(model, getLanguageFromFilename(activeFile.name));
      }
    }
  }, [activeFile]);

  if (!mounted) {
    return (
      <div className="relative h-full w-full overflow-hidden flex items-center justify-center bg-background">
        <div className="text-center p-4 text-muted-foreground">{t('editor.loading')}</div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <Editor
        height="100%"
        width="100%"
        path={getModelPath(activeFile?.id ?? 'empty')}
        defaultLanguage={languageMode}
        language={languageMode}
        value={activeFile?.content || ''}
        onChange={handleChange}
        beforeMount={handleBeforeMount}
        onMount={handleEditorDidMount}
        theme={monacoThemeName}
        options={editorOptions}
        loading={<div className="text-center p-4">{t('editor.loading')}</div>}
      />
    </div>
  );
}
