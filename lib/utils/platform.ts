const isApplePlatform = (): boolean =>
  typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test(navigator.userAgent);

const isWindowsPlatform = (): boolean =>
  typeof navigator !== 'undefined' && /windows/i.test(navigator.userAgent);

export const getPlatformLineEnding = (): 'crlf' | 'lf' => (isWindowsPlatform() ? 'crlf' : 'lf');

const APPLE_KEYS: Record<string, string> = { Mod: '⌘', Ctrl: '⌃', Shift: '⇧', Alt: '⌥' };

export const formatShortcut = (shortcut: string): string => {
  const keys = shortcut.split('+');
  return isApplePlatform()
    ? keys.map((key) => APPLE_KEYS[key] ?? key).join('')
    : keys.map((key) => (key === 'Mod' ? 'Ctrl' : key)).join('+');
};

type KeyInput = Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>;

const matchesKey = (event: KeyInput, key: string): boolean => {
  const pressed = event.key.toLowerCase();
  if (pressed === key.toLowerCase()) return true;
  return key.length === 1 && !/^[a-z]$/.test(pressed) && event.code === `Key${key}`;
};

export const matchesShortcut = (event: KeyInput, shortcut: string): boolean => {
  const keys = shortcut.split('+');
  const key = keys.pop() ?? '';
  const isApple = isApplePlatform();
  const needsMeta = isApple && keys.includes('Mod');
  const needsCtrl = keys.includes('Ctrl') || (!isApple && keys.includes('Mod'));
  return (
    event.metaKey === needsMeta &&
    event.ctrlKey === needsCtrl &&
    event.shiftKey === keys.includes('Shift') &&
    event.altKey === keys.includes('Alt') &&
    matchesKey(event, key)
  );
};

export const PHONE_QUERY = '(max-width: 639px), (pointer: coarse) and (max-height: 500px)';
export const TOUCH_QUERY = '(pointer: coarse)';

export const isTouchPhone = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  [PHONE_QUERY, TOUCH_QUERY].every((query) => window.matchMedia(query).matches);
