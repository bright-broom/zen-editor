export interface TextRange {
  start: number;
  end: number;
}

export interface TextEdit extends TextRange {
  text: string;
}

export interface TextEditor {
  getText: () => string;
  getSelection: () => TextRange;
  select: (range: TextRange, options?: { focus?: boolean }) => void;
  applyEdits: (edits: TextEdit[]) => void;
  setHighlights: (ranges: TextRange[], activeIndex: number) => void;
  onScroll: (listener: (ratio: number) => void) => () => void;
  goToLine: (line: number) => void;
  undo: () => void;
  redo: () => void;
  indent: () => void;
  outdent: () => void;
  focus: () => void;
}
