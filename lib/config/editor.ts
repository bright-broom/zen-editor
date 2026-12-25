/**
 * Monaco Editor utility constants and functions
 */

import type { editor } from 'monaco-editor';
import { getFileExtensionWithDot } from '@/lib/utils';

type Monaco = typeof import('monaco-editor');

/**
 * Monaco Editorで利用可能な言語モードのマッピング
 */
const LANGUAGE_MAPPINGS: Record<string, string> = {
  '.js': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.jsx': 'javascript',
  '.ts': 'typescript',
  '.mts': 'typescript',
  '.cts': 'typescript',
  '.tsx': 'typescript',
  '.html': 'html',
  '.htm': 'html',
  '.vue': 'html',
  '.svelte': 'html',
  '.css': 'css',
  '.scss': 'scss',
  '.less': 'less',
  '.json': 'json',
  '.jsonc': 'json',
  '.md': 'markdown',
  '.markdown': 'markdown',
  '.mdx': 'mdx',
  '.py': 'python',
  '.pyw': 'python',
  '.rb': 'ruby',
  '.java': 'java',
  '.c': 'c',
  '.h': 'c',
  '.cpp': 'cpp',
  '.cc': 'cpp',
  '.hpp': 'cpp',
  '.cs': 'csharp',
  '.php': 'php',
  '.go': 'go',
  '.rs': 'rust',
  '.sql': 'sql',
  '.xml': 'xml',
  '.svg': 'xml',
  '.xaml': 'xml',
  '.csproj': 'xml',
  '.yaml': 'yaml',
  '.yml': 'yaml',
  '.ini': 'ini',
  '.toml': 'ini',
  '.conf': 'ini',
  '.cfg': 'ini',
  '.properties': 'ini',
  '.sh': 'shell',
  '.bash': 'shell',
  '.zsh': 'shell',
  '.ps1': 'powershell',
  '.psm1': 'powershell',
  '.bat': 'bat',
  '.cmd': 'bat',
  '.kt': 'kotlin',
  '.swift': 'swift',
  '.lua': 'lua',
  '.r': 'r',
  '.dart': 'dart',
  '.pl': 'perl',
  '.vb': 'vb',
  '.graphql': 'graphql',
  '.txt': 'plaintext',
  '.log': 'plaintext',
  '.csv': 'plaintext',
  '.tsv': 'plaintext',
};

/**
 * ファイル拡張子から言語モードを判定する
 */
export const getLanguageFromFilename = (filename: string | null): string => {
  if (!filename) return 'plaintext';

  const extension = getFileExtensionWithDot(filename);
  return LANGUAGE_MAPPINGS[extension] || 'plaintext';
};

/**
 * 全角スペースをハイライトすべきか判定
 */
export const shouldHighlightFullWidthSpace = (
  mode: string,
  startPos: { lineNumber: number; column: number },
  endPos: { lineNumber: number; column: number },
  selection: {
    startLineNumber: number;
    startColumn: number;
    endLineNumber: number;
    endColumn: number;
  } | null,
  lineContent: string,
  monaco: Monaco
): boolean => {
  if (mode === 'all') return true;
  if (mode === 'boundary') return true;

  if (mode === 'selection' && selection) {
    const range = new monaco.Range(
      startPos.lineNumber,
      startPos.column,
      endPos.lineNumber,
      endPos.column
    );
    return monaco.Range.areIntersectingOrTouching(selection, range);
  }

  if (mode === 'trailing') {
    const afterSpace = lineContent.substring(startPos.column - 1);
    return afterSpace.trim().length === 0;
  }

  return false;
};

/** 「システム」選択時のフォント（日本語 Windows で MS ゴシックになるのを防ぐ） */
const SYSTEM_FONT_STACK =
  '"Cascadia Mono", Consolas, Menlo, "BIZ UDGothic", "Hiragino Kaku Gothic ProN", Meiryo, monospace';

export const resolveFontFamily = (fontFamily: string): string =>
  fontFamily === 'monospace' ? SYSTEM_FONT_STACK : fontFamily;

/**
 * デフォルトのエディタオプション（パフォーマンス最大化）
 */
export const DEFAULT_EDITOR_OPTIONS: editor.IStandaloneEditorConstructionOptions = {
  // パフォーマンス最適化
  automaticLayout: true,
  scrollBeyondLastLine: false,
  scrollBeyondLastColumn: 5,
  minimap: { enabled: false },

  // スクロール最適化
  scrollbar: {
    verticalScrollbarSize: 8,
    horizontalScrollbarSize: 8,
    alwaysConsumeMouseWheel: false,
    useShadows: false,
    vertical: 'auto',
    horizontal: 'auto',
  },
  mouseWheelScrollSensitivity: 1,
  fastScrollSensitivity: 5,
  smoothScrolling: false,
  revealHorizontalRightPadding: 30,

  // 全角の括弧や記号が警告枠で囲まれるのを防ぐ
  unicodeHighlight: { ambiguousCharacters: false, invisibleCharacters: false },

  // レンダリング最適化（不要な機能を無効化）
  renderLineHighlight: 'none',
  roundedSelection: false,
  cursorBlinking: 'solid',
  cursorSmoothCaretAnimation: 'off',
  cursorStyle: 'line',
  cursorWidth: 2,

  // 重い機能を無効化
  bracketPairColorization: { enabled: false },
  folding: false,
  foldingStrategy: 'indentation',
  showFoldingControls: 'never',
  links: false,
  colorDecorators: false,
  renderControlCharacters: false,
  renderValidationDecorations: 'off',

  // 検索・ハイライト無効化
  occurrencesHighlight: 'off',
  selectionHighlight: false,
  matchBrackets: 'never',

  // インテリセンス無効化
  quickSuggestions: false,
  suggestOnTriggerCharacters: false,
  acceptSuggestionOnEnter: 'off',
  wordBasedSuggestions: 'off',
  parameterHints: { enabled: false },

  // コードレンズ・ライトバルブ無効化
  codeLens: false,
  // @ts-expect-error Monaco types mismatch - 'off' is valid but not in type definition
  lightbulb: { enabled: 'off' },

  // ホバー無効化
  hover: { enabled: 'off' },

  // スティッキースクロール無効化（タブと重複するため）
  stickyScroll: { enabled: false },

  // フォーマット無効化
  formatOnType: false,
  formatOnPaste: false,

  // 自動補完無効化
  autoClosingBrackets: 'never',
  autoClosingQuotes: 'never',
  autoClosingDelete: 'never',
  autoSurround: 'never',
  autoIndent: 'none',

  // ドラッグ&ドロップ無効化
  dragAndDrop: false,

  // その他最適化
  rulers: [],
  selectOnLineNumbers: true,
  glyphMargin: false,
  lineDecorationsWidth: 4,
  lineNumbersMinChars: 3,
  overviewRulerBorder: false,
  overviewRulerLanes: 0,
  hideCursorInOverviewRuler: true,

  // エディタ内パディング
  padding: { top: 4, bottom: 4 },

  // アクセシビリティ（スクリーンリーダー検出時に有効化）
  accessibilitySupport: 'auto',

  // 大規模ファイル対応
  largeFileOptimizations: true,
  maxTokenizationLineLength: 5000,
  stopRenderingLineAfter: 10000,
};
