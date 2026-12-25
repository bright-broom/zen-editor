import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatShortcut, matchesShortcut } from '@/lib/utils';

const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';

const press = (key: string, options: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', { key, ...options });

const useAgent = (value: string) => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(value);

describe('ショートカット', () => {
  afterEach(() => vi.restoreAllMocks());

  it('Windows では Ctrl、Mac では Command を使う', () => {
    useAgent(WINDOWS);
    expect(formatShortcut('Mod+Shift+S')).toBe('Ctrl+Shift+S');
    expect(matchesShortcut(press('s', { ctrlKey: true }), 'Mod+S')).toBe(true);
    expect(matchesShortcut(press('s', { metaKey: true }), 'Mod+S')).toBe(false);

    useAgent(MAC);
    expect(formatShortcut('Mod+Shift+S')).toBe('⌘⇧S');
    expect(matchesShortcut(press('s', { metaKey: true }), 'Mod+S')).toBe(true);
    expect(matchesShortcut(press('p', { ctrlKey: true }), 'Mod+P')).toBe(false);
  });

  it('修飾キーの違いを区別する', () => {
    useAgent(WINDOWS);
    const event = press('S', { ctrlKey: true, shiftKey: true });
    expect(matchesShortcut(event, 'Mod+S')).toBe(false);
    expect(matchesShortcut(event, 'Mod+Shift+S')).toBe(true);
  });

  it('Alt で別の文字になる配列でも物理キーで判定する', () => {
    useAgent(MAC);
    expect(matchesShortcut(press('π', { altKey: true, code: 'KeyP' }), 'Alt+P')).toBe(true);
  });
});
