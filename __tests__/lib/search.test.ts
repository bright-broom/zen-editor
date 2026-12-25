import { describe, expect, it } from 'vitest';
import {
  createSearchPattern,
  expandReplacement,
  findMatches,
  findNearestMatch,
  type SearchOptions,
} from '@/lib/editor/search';

const OFF: SearchOptions = { isRegex: false, isCaseSensitive: false, isWholeWord: false };

const search = (text: string, query: string, options: Partial<SearchOptions> = {}) => {
  const pattern = createSearchPattern(query, { ...OFF, ...options });
  if ('errorKey' in pattern) return pattern.errorKey;
  return findMatches(text, pattern.regex).map(({ start, end }) => text.slice(start, end));
};

describe('検索', () => {
  it('記号をそのままの文字として探す', () => {
    expect(search('a.b axb (a.b)', 'a.b')).toEqual(['a.b', 'a.b']);
  });

  it('大文字と小文字の区別を切り替えられる', () => {
    expect(search('Cat cat', 'cat')).toHaveLength(2);
    expect(search('Cat cat', 'cat', { isCaseSensitive: true })).toEqual(['cat']);
  });

  it('単語単位では単語の一部に一致しない', () => {
    expect(search('cat concat cat', 'cat', { isWholeWord: true })).toHaveLength(2);
  });

  it('単語単位でも日本語を検索できる', () => {
    expect(search('吾輩は猫である', '猫', { isWholeWord: true })).toEqual(['猫']);
  });

  it('正規表現が複数行にまたがって一致する', () => {
    expect(search('a\nb\nc', 'a\\nb', { isRegex: true })).toEqual(['a\nb']);
    expect(search('a\nb', '^', { isRegex: true })).toEqual(['', '']);
  });

  it('誤った正規表現と重すぎる正規表現を区別して知らせる', () => {
    expect(search('', '[a(', { isRegex: true })).toBe('search.errors.invalid');
    expect(search('', '(a+)+$', { isRegex: true })).toBe('search.errors.complex');
    expect(search('', 'a'.repeat(1001))).toBe('search.errors.tooLong');
  });

  it('入れ子の繰り返しだけを断り、よく使う正規表現は通す', () => {
    for (const query of ['((a+))+', '(a*b)*', '(\\w+){2,}']) {
      expect(search('', query, { isRegex: true })).toBe('search.errors.complex');
    }
    for (const query of ['(\\d+)-(\\d+)', '([+*])+', '(\\+)+', '(ab)+', 'a+b*']) {
      expect(search('', query, { isRegex: true })).toEqual([]);
    }
  });

  it('カーソルより後ろの最初の一致を選び、なければ先頭に戻る', () => {
    const matches = [
      { start: 2, end: 3 },
      { start: 8, end: 9 },
    ];
    expect(findNearestMatch(matches, 5)).toBe(1);
    expect(findNearestMatch(matches, 9)).toBe(0);
    expect(findNearestMatch([], 0)).toBe(-1);
  });
});

describe('置換文字列', () => {
  it('正規表現では参照とエスケープを展開する', () => {
    expect(expandReplacement('$2-$1\\n$&$$', ['ab', 'a', 'b'], true)).toBe('b-a\nab$');
    expect(expandReplacement('$9', ['a'], true)).toBe('$9');
  });

  it('通常の検索では入力どおりに置き換える', () => {
    expect(expandReplacement('$1\\n', ['a'], false)).toBe('$1\\n');
  });
});
