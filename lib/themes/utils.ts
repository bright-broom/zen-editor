import type { EditorColors, EditorTheme } from './types';
import { DARK_THEMES } from './dark-themes';
import { LIGHT_THEMES } from './light-themes';

export const CUSTOM_THEMES: EditorTheme[] = [...DARK_THEMES, ...LIGHT_THEMES];

export const getThemeById = (id: string): EditorTheme | undefined =>
  CUSTOM_THEMES.find((theme) => theme.id === id);

export const DEFAULT_EDITOR_COLORS: Record<'light' | 'dark', EditorColors> = {
  light: {
    background: '#ffffff',
    foreground: '#1f2630',
    whitespace: '#284f8059',
    lineNumber: '#8a94a1',
    selection: '#284f8030',
    cursor: '#284f80',
  },
  dark: {
    background: '#1b2028',
    foreground: '#dbe1e8',
    whitespace: '#93bbe659',
    lineNumber: '#6d7886',
    selection: '#93bbe638',
    cursor: '#93bbe6',
  },
};
