import { describe, expect, it } from 'vitest';
import {
  applyTextEdits,
  countLines,
  getIndentEdits,
  getLineStart,
  getOutdentEdits,
  getPosition,
} from '@/lib/editor/lines';

const TEXT = 'one\n  two\n\nthree';

describe('行の計算', () => {
  it('位置と行番号を相互に変換する', () => {
    expect(countLines(TEXT)).toBe(4);
    expect(getPosition(TEXT, 0)).toEqual({ line: 1, column: 1 });
    expect(getPosition(TEXT, 3)).toEqual({ line: 1, column: 4 });
    expect(getPosition(TEXT, 4)).toEqual({ line: 2, column: 1 });
    expect(getPosition(TEXT, TEXT.length)).toEqual({ line: 4, column: 6 });
    expect(getLineStart(TEXT, 2)).toBe(4);
    expect(getLineStart(TEXT, 99)).toBe(11);
  });

  it('空の文書でも 1 行 1 列になる', () => {
    expect(countLines('')).toBe(1);
    expect(getPosition('', 0)).toEqual({ line: 1, column: 1 });
  });
});

describe('字下げ', () => {
  const indent = (text: string, start: number, end: number) =>
    applyTextEdits(text, getIndentEdits(text, { start, end }, 2));
  const outdent = (text: string, start: number, end: number) =>
    applyTextEdits(text, getOutdentEdits(text, { start, end }, 2));

  it('選択した行だけを字下げし、空行は飛ばす', () => {
    expect(indent(TEXT, 0, TEXT.length)).toBe('  one\n    two\n\n  three');
    expect(indent(TEXT, 5, 6)).toBe('one\n    two\n\nthree');
  });

  it('行末の改行だけを選んでも次の行は動かさない', () => {
    expect(indent('a\nb', 0, 2)).toBe('  a\nb');
  });

  it('字下げを戻す', () => {
    expect(outdent('  a\n b\n\tc\nd', 0, 11)).toBe('a\nb\nc\nd');
  });
});
