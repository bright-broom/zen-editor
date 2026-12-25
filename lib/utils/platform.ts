const isApplePlatform = (): boolean =>
  typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test(navigator.userAgent);

const isWindowsPlatform = (): boolean =>
  typeof navigator !== 'undefined' && /windows/i.test(navigator.userAgent);

export const getPlatformLineEnding = (): 'crlf' | 'lf' => (isWindowsPlatform() ? 'crlf' : 'lf');

const APPLE_KEYS: Record<string, string> = { Mod: '⌘', Shift: '⇧', Alt: '⌥' };

export const getShortcutKeys = (shortcut: string): string[] => {
  const keys = shortcut.split('+');
  return isApplePlatform()
    ? keys.map((key) => APPLE_KEYS[key] ?? key)
    : keys.map((key) => (key === 'Mod' ? 'Ctrl' : key));
};

export const formatShortcut = (shortcut: string): string =>
  getShortcutKeys(shortcut).join(isApplePlatform() ? '' : '+');
