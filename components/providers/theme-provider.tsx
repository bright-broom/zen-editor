import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useEditorStore } from '@/lib/store';
import { CUSTOM_THEMES, type EditorTheme } from '@/lib/themes';

type ResolvedTheme = 'light' | 'dark';

interface ThemeContextValue {
  theme: string;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: string) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const camelToKebab = (str: string): string => str.replace(/([A-Z])/g, '-$1').toLowerCase();

const getSystemTheme = (): ResolvedTheme => {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const applyThemeColors = (theme: EditorTheme) => {
  const root = document.documentElement;
  let styleEl = document.getElementById('custom-theme-vars') as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'custom-theme-vars';
    document.head.appendChild(styleEl);
  }

  const cssVars = Object.entries(theme.colors)
    .map(([key, value]) => `--${camelToKebab(key)}: ${value} !important;`)
    .join('\n  ');

  styleEl.textContent = `:root { ${cssVars} } .dark { ${cssVars} }`;
  root.setAttribute('data-custom-theme', theme.id);
};

const resetThemeColors = () => {
  const styleEl = document.getElementById('custom-theme-vars');
  if (styleEl) styleEl.remove();
  document.documentElement.removeAttribute('data-custom-theme');
};

export const useTheme = (): ThemeContextValue => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: 'system',
      resolvedTheme: 'light',
      setTheme: () => {},
    };
  }
  return ctx;
};

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const editorTheme = useEditorStore((state) => state.settings.theme);
  const updateSettings = useEditorStore((state) => state.updateSettings);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const customTheme = useMemo(() => CUSTOM_THEMES.find((t) => t.id === editorTheme), [editorTheme]);

  const resolvedTheme: ResolvedTheme = useMemo(() => {
    if (customTheme) return customTheme.type;
    if (editorTheme === 'dark') return 'dark';
    if (editorTheme === 'light') return 'light';
    return systemTheme;
  }, [customTheme, editorTheme, systemTheme]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(resolvedTheme);

    if (customTheme) {
      applyThemeColors(customTheme);
    } else {
      resetThemeColors();
    }
  }, [resolvedTheme, customTheme]);

  const setTheme = useCallback(
    (nextTheme: string) => {
      updateSettings({ theme: nextTheme });
    },
    [updateSettings]
  );

  const value = useMemo(
    () => ({ theme: editorTheme, resolvedTheme, setTheme }),
    [editorTheme, resolvedTheme, setTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
