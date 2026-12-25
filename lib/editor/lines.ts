import type { TextEdit, TextRange } from '@/lib/editor/text-editor';

export const getLineStart = (text: string, line: number): number => {
  let start = 0;
  for (let current = 1; current < line; current++) {
    const next = text.indexOf('\n', start);
    if (next === -1) return start;
    start = next + 1;
  }
  return start;
};

export const getPosition = (text: string, offset: number): { line: number; column: number } => {
  let line = 1;
  let lineStart = 0;
  for (let next = text.indexOf('\n'); next !== -1 && next < offset;) {
    line++;
    lineStart = next + 1;
    next = text.indexOf('\n', lineStart);
  }
  return { line, column: offset - lineStart + 1 };
};

export const countLines = (text: string): number => {
  let lines = 1;
  for (let index = text.indexOf('\n'); index !== -1; index = text.indexOf('\n', index + 1)) lines++;
  return lines;
};

const getSelectedLineStarts = (text: string, { start, end }: TextRange): number[] => {
  const starts = [text.lastIndexOf('\n', start - 1) + 1];
  if (start === 0) starts[0] = 0;
  for (let next = text.indexOf('\n', starts[0]); next !== -1 && next + 1 < end;) {
    starts.push(next + 1);
    next = text.indexOf('\n', next + 1);
  }
  return starts;
};

export const getIndentEdits = (text: string, range: TextRange, tabSize: number): TextEdit[] => {
  const starts = getSelectedLineStarts(text, range);
  return starts
    .filter((start) => starts.length === 1 || (text[start] !== '\n' && start < text.length))
    .map((start) => ({ start, end: start, text: ' '.repeat(tabSize) }));
};

export const getOutdentEdits = (text: string, range: TextRange, tabSize: number): TextEdit[] =>
  getSelectedLineStarts(text, range).flatMap((start) => {
    const indent = new RegExp(`^(?:\\t| {1,${tabSize}})`).exec(text.slice(start, start + tabSize));
    return indent ? [{ start, end: start + indent[0].length, text: '' }] : [];
  });

export const applyTextEdits = (text: string, edits: TextEdit[]): string => {
  const parts: string[] = [];
  let cursor = 0;
  for (const edit of [...edits].sort((a, b) => a.start - b.start)) {
    parts.push(text.slice(cursor, edit.start), edit.text);
    cursor = edit.end;
  }
  parts.push(text.slice(cursor));
  return parts.join('');
};
