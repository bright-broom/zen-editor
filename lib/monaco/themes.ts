import {
  CUSTOM_THEMES,
  DEFAULT_EDITOR_COLORS,
  getThemeById,
  type EditorColors,
} from '@/lib/themes';

type Monaco = typeof import('monaco-editor/editor.js');
type ThemeType = 'light' | 'dark';

const SYNTAX_COLORS: Record<ThemeType, Record<string, string>> = {
  light: {
    keyword: '284f80',
    string: '9a3b22',
    'string.link': '284f80',
    comment: '667281',
    number: '1f6f5c',
    type: '6b4a8c',
    variable: '7a4b12',
  },
  dark: {
    keyword: '93bbe6',
    string: 'eba287',
    'string.link': '93bbe6',
    comment: '8592a2',
    number: '86cdb8',
    type: 'c3a8e0',
    variable: 'e2bf86',
  },
};

const defineTheme = (monaco: Monaco, id: string, type: ThemeType, colors: EditorColors): void =>
  monaco.editor.defineTheme(`zen-${id}`, {
    base: type === 'dark' ? 'vs-dark' : 'vs',
    inherit: true,
    rules: Object.entries(SYNTAX_COLORS[type]).map(([token, foreground]) => ({
      token,
      foreground,
    })),
    colors: {
      'editor.background': colors.background,
      'editor.foreground': colors.foreground,
      'editorWhitespace.foreground': colors.whitespace,
      'editorLineNumber.foreground': colors.lineNumber,
      'editorLineNumber.activeForeground': colors.foreground,
      'editor.selectionBackground': colors.selection,
      'editorCursor.foreground': colors.cursor,
    },
  });

export const defineThemes = (monaco: Monaco): void => {
  defineTheme(monaco, 'light', 'light', DEFAULT_EDITOR_COLORS.light);
  defineTheme(monaco, 'dark', 'dark', DEFAULT_EDITOR_COLORS.dark);
  CUSTOM_THEMES.forEach((theme) => defineTheme(monaco, theme.id, theme.type, theme.editor));
};

export const getMonacoThemeName = (themeId: string, resolvedTheme: ThemeType): string =>
  `zen-${getThemeById(themeId)?.id ?? resolvedTheme}`;
