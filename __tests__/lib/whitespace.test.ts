import { describe, expect, it } from 'vitest';
import { findSpaces } from '@/lib/editor/whitespace';
import type { WhitespaceMode } from '@/lib/types/editor';

const TEXT = ' a b  c　d　 \n　e';
const find = (halfWidth: WhitespaceMode, fullWidth: WhitespaceMode, start = 0) =>
  findSpaces(TEXT, { start, end: TEXT.length }, { halfWidth, fullWidth }, { start: 2, end: 8 });

describe('findSpaces', () => {
  it('半角と全角を分けて、すべて見つける', () => {
    expect(find('all', 'all')).toEqual({ halfWidth: [0, 2, 4, 5, 10], fullWidth: [7, 9, 12] });
    expect(find('all', 'all', 6)).toEqual({ halfWidth: [10], fullWidth: [7, 9, 12] });
    expect(find('none', 'none')).toEqual({ halfWidth: [], fullWidth: [] });
  });

  it('設定に応じて絞り込む', () => {
    expect(find('boundary', 'boundary')).toEqual({
      halfWidth: [0, 4, 5, 10],
      fullWidth: [7, 9, 12],
    });
    expect(find('selection', 'selection')).toEqual({ halfWidth: [2, 4, 5], fullWidth: [7] });
    expect(find('trailing', 'trailing')).toEqual({ halfWidth: [10], fullWidth: [9] });
  });
});
