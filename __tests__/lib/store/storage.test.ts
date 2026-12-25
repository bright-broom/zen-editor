import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSafeStorage } from '@/lib/store/storage';
import { mergeSessions } from '@/lib/store/session';

describe('設定の保存先', () => {
  const items = new Map<string, string>();

  beforeEach(() => {
    items.clear();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
      removeItem: (key: string) => items.delete(key),
    });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('保存した値を読み戻せる', () => {
    const storage = createSafeStorage();
    storage?.setItem('key', { state: { a: 1 }, version: 0 });
    expect(storage?.getItem('key')).toEqual({ state: { a: 1 }, version: 0 });
    storage?.removeItem('key');
    expect(storage?.getItem('key')).toBeNull();
  });

  it('壊れた値や書き込み失敗でも止まらない', () => {
    const storage = createSafeStorage();
    items.set('broken', '{{{');
    expect(storage?.getItem('broken')).toBeNull();
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('quota');
      },
    });
    expect(() => storage?.setItem('key', { state: {}, version: 0 })).not.toThrow();
  });
});

describe('編集中の内容の復元', () => {
  const file = (id: string, content: string) => ({
    id,
    content,
    name: id,
    lastModified: 0,
    isDirty: true,
  });
  const session = (files: ReturnType<typeof file>[]) => ({
    files,
    order: files.map(({ id }) => id),
    activeFileId: files[0]?.id ?? null,
  });

  it('終了間際の控えを、保存済みの内容より優先する', () => {
    const saved = session([file('a', 'old'), file('b', 'b')]);
    const journal = { ...session([file('a', 'new')]), order: ['b', 'a'], activeFileId: 'b' };
    const merged = mergeSessions(saved, journal);
    expect(merged?.files.map(({ content }) => content)).toEqual(['b', 'new']);
    expect(merged?.activeFileId).toBe('b');
  });

  it('控えで閉じたファイルは復元しない', () => {
    const merged = mergeSessions(
      session([file('a', 'a'), file('b', 'b')]),
      session([file('b', 'b')])
    );
    expect(merged?.order).toEqual(['b']);
  });

  it('片方しかなければそのまま使う', () => {
    const saved = session([file('a', 'a')]);
    expect(mergeSessions(saved, null)).toBe(saved);
    expect(mergeSessions(null, null)).toBeNull();
  });
});
