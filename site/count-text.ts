export interface TextCounts {
  characters: number;
  withoutSpaces: number;
  words: number;
  lines: number;
  bytes: number;
  manuscriptPages: number;
  readingMinutes: number;
}

const MANUSCRIPT_COLUMNS = 20;
const MANUSCRIPT_ROWS = 20;
const WORDS_PER_MINUTE = 230;

const segmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;

const countCharacters = (text: string): number => {
  if (!segmenter) return [...text].length;
  let total = 0;
  for (const _segment of segmenter.segment(text)) total++;
  return total;
};

export const countText = (source: string): TextCounts => {
  const text = source.replace(/\r\n?/g, '\n');
  const lines = text ? text.split('\n') : [];
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const rows = lines.reduce(
    (total, line) => total + Math.max(1, Math.ceil(countCharacters(line) / MANUSCRIPT_COLUMNS)),
    0
  );
  return {
    characters: countCharacters(text.replace(/\n/g, '')),
    withoutSpaces: countCharacters(text.replace(/\s/g, '')),
    words,
    lines: lines.length,
    bytes: new TextEncoder().encode(text).length,
    manuscriptPages: Math.ceil(rows / MANUSCRIPT_ROWS),
    readingMinutes: Math.ceil(words / WORDS_PER_MINUTE),
  };
};
