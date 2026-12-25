import type { editor } from 'monaco-editor';
import type { TextEditor, TextRange } from '@/lib/editor/text-editor';

type Monaco = typeof import('monaco-editor/editor.js');

const EDIT_SOURCE = 'zen-editor';

export const createMonacoAdapter = (
  monaco: Monaco,
  instance: editor.IStandaloneCodeEditor
): TextEditor => {
  const highlights = instance.createDecorationsCollection();

  const toMonacoRange = (model: editor.ITextModel, { start, end }: TextRange) =>
    monaco.Range.fromPositions(model.getPositionAt(start), model.getPositionAt(end));

  const run = (command: string): void => {
    instance.focus();
    instance.trigger(EDIT_SOURCE, command, null);
  };

  return {
    getText: () => instance.getModel()?.getValue() ?? '',

    getSelection: () => {
      const model = instance.getModel();
      const selection = instance.getSelection();
      if (!model || !selection) return { start: 0, end: 0 };
      return {
        start: model.getOffsetAt(selection.getStartPosition()),
        end: model.getOffsetAt(selection.getEndPosition()),
      };
    },

    select: (range, options) => {
      const model = instance.getModel();
      if (!model) return;
      const target = toMonacoRange(model, range);
      instance.setSelection(target);
      instance.revealRangeInCenterIfOutsideViewport(target);
      if (options?.focus) instance.focus();
    },

    applyEdits: (edits) => {
      const model = instance.getModel();
      if (!model) return;
      instance.pushUndoStop();
      instance.executeEdits(
        EDIT_SOURCE,
        edits.map((edit) => ({ range: toMonacoRange(model, edit), text: edit.text }))
      );
      instance.pushUndoStop();
    },

    setHighlights: (ranges, activeIndex) => {
      const model = instance.getModel();
      if (!model) return;
      highlights.set(
        ranges.map((range, index) => ({
          range: toMonacoRange(model, range),
          options: {
            inlineClassName: index === activeIndex ? 'search-match-active' : 'search-match',
          },
        }))
      );
    },

    onScroll: (listener) => {
      const subscription = instance.onDidScrollChange((event) => {
        const scrollable = event.scrollHeight - instance.getLayoutInfo().height;
        if (event.scrollTopChanged && scrollable > 0) listener(event.scrollTop / scrollable);
      });
      return () => subscription.dispose();
    },

    goToLine: (line) => {
      const model = instance.getModel();
      if (!model) return;
      const lineNumber = Math.min(Math.max(line, 1), model.getLineCount());
      instance.setPosition({ lineNumber, column: 1 });
      instance.revealLineInCenter(lineNumber);
      instance.focus();
    },

    undo: () => run('undo'),
    redo: () => run('redo'),
    indent: () => run('editor.action.indentLines'),
    outdent: () => run('editor.action.outdentLines'),
    focus: () => instance.focus(),
  };
};
