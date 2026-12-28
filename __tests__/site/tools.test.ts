import { describe, expect, it } from 'vitest';
import { countText } from '@/site/count-text';
import { diffLines } from '@/site/diff-lines';

const show = (before: string, after: string) =>
  diffLines(before, after)?.map(({ type, text }) => `${type[0]}:${text}`);

describe('diffLines', () => {
  it('returns every line when the texts are the same', () => {
    expect(show('a\nb', 'a\nb')).toEqual(['s:a', 's:b']);
  });

  it('marks removed, added and changed lines', () => {
    expect(show('a\nb\nc\nd', 'a\nB\nc\nx\nd')).toEqual(['s:a', 'r:b', 'a:B', 's:c', 'a:x', 's:d']);
  });

  it('keeps line numbers for both sides after an insertion', () => {
    expect(diffLines('a\nb', 'new\na\nb')?.at(-1)).toEqual({
      type: 'same',
      text: 'b',
      oldLine: 2,
      newLine: 3,
    });
  });

  it('does not match repeated lines twice when the shared ends overlap', () => {
    expect(show('a\na', 'a')).toEqual(['s:a', 'r:a']);
    expect(show('a', 'a\na\na')).toEqual(['s:a', 'a:a', 'a:a']);
  });

  it('gives up on texts that would take too much memory', () => {
    const lines = (prefix: string) =>
      Array.from({ length: 6000 }, (_, index) => `${prefix}${index}`).join('\n');
    expect(diffLines(lines('a'), lines('b'))).toBeNull();
  });
});

describe('countText', () => {
  it('returns zero for an empty text', () => {
    expect(countText('')).toEqual({
      characters: 0,
      withoutSpaces: 0,
      words: 0,
      lines: 0,
      bytes: 0,
      manuscriptPages: 0,
      readingMinutes: 0,
    });
  });

  it('counts emoji as one character and leaves out line breaks', () => {
    expect(countText('家族👨‍👩‍👧\r\nA　B C')).toMatchObject({
      characters: 8,
      withoutSpaces: 6,
      lines: 2,
    });
  });

  it('counts words', () => {
    expect(countText('  one two\nthree ')).toMatchObject({ words: 3, readingMinutes: 1 });
  });

  it('fills manuscript pages row by row', () => {
    expect(countText('あ'.repeat(400)).manuscriptPages).toBe(1);
    expect(countText('あ'.repeat(401)).manuscriptPages).toBe(2);
    expect(countText('あ\n'.repeat(20)).manuscriptPages).toBe(2);
  });
});
