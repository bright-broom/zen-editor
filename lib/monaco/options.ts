import type { editor } from 'monaco-editor';
import { resolveFontFamily } from '@/lib/editor/fonts';
import type { EditorSettings } from '@/lib/types/editor';

const BASE_OPTIONS: editor.IStandaloneEditorConstructionOptions = {
  automaticLayout: true,
  scrollBeyondLastLine: false,
  minimap: { enabled: false },
  renderFinalNewline: 'on',
  scrollbar: {
    verticalScrollbarSize: 10,
    horizontalScrollbarSize: 10,
    alwaysConsumeMouseWheel: false,
    useShadows: false,
  },
  unicodeHighlight: { ambiguousCharacters: false, invisibleCharacters: false },
  renderLineHighlight: 'none',
  roundedSelection: false,
  cursorWidth: 2,
  bracketPairColorization: { enabled: false },
  folding: false,
  links: false,
  colorDecorators: false,
  renderValidationDecorations: 'off',
  occurrencesHighlight: 'off',
  selectionHighlight: false,
  matchBrackets: 'never',
  quickSuggestions: false,
  suggestOnTriggerCharacters: false,
  acceptSuggestionOnEnter: 'off',
  wordBasedSuggestions: 'off',
  parameterHints: { enabled: false },
  codeLens: false,
  stickyScroll: { enabled: false },
  autoClosingBrackets: 'never',
  autoClosingQuotes: 'never',
  autoClosingDelete: 'never',
  autoSurround: 'never',
  autoIndent: 'none',
  dragAndDrop: false,
  glyphMargin: false,
  lineDecorationsWidth: 16,
  lineNumbersMinChars: 3,
  overviewRulerBorder: false,
  overviewRulerLanes: 0,
  hideCursorInOverviewRuler: true,
  padding: { top: 12, bottom: 24 },
  largeFileOptimizations: true,
  maxTokenizationLineLength: 5000,
};

export const getEditorOptions = (
  settings: EditorSettings
): editor.IStandaloneEditorConstructionOptions => ({
  ...BASE_OPTIONS,
  fontSize: settings.fontSize,
  fontFamily: resolveFontFamily(settings.fontFamily),
  lineHeight: settings.lineHeight,
  tabSize: settings.tabSize,
  wordWrap: settings.wordWrap ? 'on' : 'off',
  lineNumbers: settings.showLineNumbers ? 'on' : 'off',
  renderWhitespace: settings.showWhitespace,
});
