import { useEffect, useState } from 'react';
import type { editor } from 'monaco-editor';
import { monaco } from '@/lib/monaco/setup';

interface RulerState {
  left: number;
  width: number;
  charWidth: number;
  scrollLeft: number;
  cursorLeft: number;
}

const LABEL_STEP = 10;

const readState = (instance: editor.IStandaloneCodeEditor): RulerState => {
  const layout = instance.getLayoutInfo();
  const position = instance.getPosition();
  const cursor = position && instance.getScrolledVisiblePosition(position);
  return {
    left: layout.contentLeft,
    width: layout.contentWidth,
    charWidth: instance.getOption(monaco.editor.EditorOption.fontInfo)
      .typicalHalfwidthCharacterWidth,
    scrollLeft: instance.getScrollLeft(),
    cursorLeft: cursor ? cursor.left - layout.contentLeft : 0,
  };
};

export const ColumnRuler = ({ instance }: { instance: editor.IStandaloneCodeEditor }) => {
  const [state, setState] = useState(() => readState(instance));

  useEffect(() => {
    const update = () => setState(readState(instance));
    update();
    const subscriptions = [
      instance.onDidLayoutChange(update),
      instance.onDidChangeConfiguration(update),
      instance.onDidScrollChange(update),
      instance.onDidChangeCursorPosition(update),
      instance.onDidChangeModel(update),
    ];
    return () => subscriptions.forEach((subscription) => subscription.dispose());
  }, [instance]);

  const step = state.charWidth * LABEL_STEP;
  const first = Math.floor(state.scrollLeft / step);
  const count = Math.ceil(state.width / step) + 1;

  return (
    <div
      aria-hidden="true"
      className="column-ruler relative h-5 shrink-0 select-none overflow-hidden border-b text-muted-foreground"
    >
      <div
        className="absolute inset-y-0 overflow-hidden"
        style={{ left: state.left, width: state.width }}
      >
        {Array.from({ length: count }, (_, index) => first + index).map((mark) => (
          <span
            key={mark}
            className="absolute bottom-0 h-2 border-l border-input"
            style={{ left: mark * step - state.scrollLeft }}
          >
            <span className="absolute -top-2 left-1 text-[10px] leading-none tabular-nums">
              {mark * LABEL_STEP}
            </span>
          </span>
        ))}
        <span
          className="absolute bottom-0 h-full w-0.5 bg-primary"
          style={{ left: state.cursorLeft }}
        />
      </div>
    </div>
  );
};
