import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { isNativeApp } from '@/lib/native/platform';
import { useEditorStore } from '@/lib/store/editor-settings-store';
import { getThemeById, type EditorTheme } from '@/lib/themes';

type ResolvedTheme = 'light' | 'dark';

interface ThemeContextValue {
  theme: string;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: string) => void;
}

const DARK_QUERY = '(prefers-color-scheme: dark)';

const ThemeContext = createContext<ThemeContextValue | null>(null);

const toVariableName = (key: string): string => `--${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`;

const subscribeToSystemTheme = (onChange: () => void) => {
  const media = window.matchMedia(DARK_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};

const prefersDark = (): boolean => window.matchMedia(DARK_QUERY).matches;

const resolveTheme = (
  theme: string,
  customTheme: EditorTheme | undefined,
  isSystemDark: boolean
): ResolvedTheme => {
  if (customTheme) return customTheme.type;
  if (theme === 'light' || theme === 'dark') return theme;
  return isSystemDark ? 'dark' : 'light';
};

const syncBrowserColor = (): void => {
  const color = getComputedStyle(document.documentElement).getPropertyValue('--background').trim();
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => meta.setAttribute('content', `hsl(${color.split(' ').join(', ')})`));
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within a ThemeProvider');
  return context;
};

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const theme = useEditorStore((state) => state.settings.theme);
  const updateSettings = useEditorStore((state) => state.updateSettings);
  const isSystemDark = useSyncExternalStore(subscribeToSystemTheme, prefersDark);
  const customTheme = getThemeById(theme);
  const resolvedTheme = resolveTheme(theme, customTheme, isSystemDark);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', resolvedTheme === 'dark');
    root.style.colorScheme = resolvedTheme;
    const colors = Object.entries(customTheme?.colors ?? {});
    colors.forEach(([key, value]) => root.style.setProperty(toVariableName(key), value));
    syncBrowserColor();
    if (isNativeApp) {
      const style = resolvedTheme === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light;
      void SystemBars.setStyle({ style });
    }
    return () => colors.forEach(([key]) => root.style.removeProperty(toVariableName(key)));
  }, [resolvedTheme, customTheme]);

  const setTheme = useCallback(
    (nextTheme: string) => updateSettings({ theme: nextTheme }),
    [updateSettings]
  );
  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme }),
    [theme, resolvedTheme, setTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
