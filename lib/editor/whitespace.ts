import type { TextRange } from '@/lib/editor/text-editor';
import type { WhitespaceMode } from '@/lib/types/editor';

interface SpaceModes {
  halfWidth: WhitespaceMode;
  fullWidth: WhitespaceMode;
}

interface Spaces {
  halfWidth: number[];
  fullWidth: number[];
}

const FULL_WIDTH_SPACE = '\u3000';

const isBlank = (char: string | undefined): boolean =>
  char === ' ' || char === '\t' || char === FULL_WIDTH_SPACE;

const isLineEdge = (char: string | undefined): boolean => char === undefined || char === '\n';

const isTrailing = (text: string, offset: number): boolean => {
  let next = offset + 1;
  while (isBlank(text[next])) next++;
  return isLineEdge(text[next]);
};

const isMarked = (
  text: string,
  offset: number,
  mode: WhitespaceMode,
  selection: TextRange
): boolean => {
  switch (mode) {
    case 'none':
      return false;
    case 'all':
      return true;
    case 'selection':
      return offset >= selection.start && offset < selection.end;
    case 'trailing':
      return isTrailing(text, offset);
    case 'boundary':
      return [text[offset - 1], text[offset + 1]].some(
        (neighbor) => isBlank(neighbor) || isLineEdge(neighbor)
      );
  }
};

export const findSpaces = (
  text: string,
  range: TextRange,
  modes: SpaceModes,
  selection: TextRange
): Spaces => {
  const spaces: Spaces = { halfWidth: [], fullWidth: [] };
  const fullWidthMode = modes.fullWidth === 'boundary' ? 'all' : modes.fullWidth;
  for (let offset = range.start; offset < range.end; offset++) {
    const char = text[offset];
    if (char === ' ' && isMarked(text, offset, modes.halfWidth, selection)) {
      spaces.halfWidth.push(offset);
    } else if (char === FULL_WIDTH_SPACE && isMarked(text, offset, fullWidthMode, selection)) {
      spaces.fullWidth.push(offset);
    }
  }
  return spaces;
};
