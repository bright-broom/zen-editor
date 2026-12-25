import type { editor, IDisposable } from 'monaco-editor';
import type { WhitespaceMode } from '@/lib/types/editor';

const UPDATE_DELAY_MS = 100;

export const highlightFullWidthSpaces = (
  instance: editor.IStandaloneCodeEditor,
  mode: WhitespaceMode,
  hoverText: string
): (() => void) => {
  if (mode === 'none') return () => {};
  const decorations = instance.createDecorationsCollection();
  let timer: ReturnType<typeof setTimeout> | null = null;

  const isVisible = (model: editor.ITextModel, line: number, column: number): boolean => {
    if (mode === 'selection') {
      return (instance.getSelections() ?? []).some((selection) =>
        selection.containsRange({
          startLineNumber: line,
          startColumn: column,
          endLineNumber: line,
          endColumn: column + 1,
        })
      );
    }
    if (mode === 'trailing')
      return (
        model
          .getLineContent(line)
          .slice(column - 1)
          .trim() === ''
      );
    return true;
  };

  const update = (): void => {
    const model = instance.getModel();
    if (!model) return;
    decorations.set(
      model
        .findMatches('\u3000', false, false, true, null, false)
        .filter(({ range }) => isVisible(model, range.startLineNumber, range.startColumn))
        .map(({ range }) => ({
          range,
          options: {
            inlineClassName: 'fullwidth-space',
            hoverMessage: { value: hoverText },
          },
        }))
    );
  };

  const schedule = (): void => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(update, UPDATE_DELAY_MS);
  };

  const subscriptions: IDisposable[] = [
    instance.onDidChangeModel(schedule),
    instance.onDidChangeModelContent(schedule),
  ];
  if (mode === 'selection') subscriptions.push(instance.onDidChangeCursorSelection(schedule));
  update();

  return () => {
    if (timer) clearTimeout(timer);
    subscriptions.forEach((subscription) => subscription.dispose());
    decorations.clear();
  };
};
