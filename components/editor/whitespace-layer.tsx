import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { findSpaces } from '@/lib/editor/whitespace';
import { useEditorStore } from '@/lib/store/editor-settings-store';

interface WhitespaceLayerProps {
  text: string;
  textareaRef: RefObject<HTMLTextAreaElement>;
}

interface Marks {
  dots: string;
  boxes: string;
}

const NO_MARKS: Marks = { dots: '', boxes: '' };
const OVERSCAN_DELAY_MS = 150;
const MAX_MARKS = 4000;
const BOX_INSET = 0.14;

const getRect = (node: Text, offset: number): DOMRect | undefined => {
  const range = document.createRange();
  range.setStart(node, offset);
  range.setEnd(node, offset + 1);
  return range.getClientRects()[0];
};

const findOffsetBelow = (node: Text, y: number): number => {
  const text = node.data;
  let low = 0;
  let high = text.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    let offset = middle;
    let rect: DOMRect | undefined;
    while (offset < high && !rect) {
      if (text[offset] !== '\n') rect = getRect(node, offset);
      if (!rect) offset++;
    }
    if (!rect || rect.top >= y) high = middle;
    else low = offset + 1;
  }
  return low;
};

export const WhitespaceLayer = ({ text, textareaRef }: WhitespaceLayerProps) => {
  const textRef = useRef<HTMLDivElement>(null);
  const coveredRef = useRef({ top: 0, bottom: 0 });
  const settings = useEditorStore((state) => state.settings);
  const { showWhitespace: halfWidth, showFullWidthSpace: fullWidth } = settings;
  const [marks, setMarks] = useState(NO_MARKS);

  const update = useCallback(
    (overscan: number) => {
      const node = textRef.current?.firstChild;
      const container = textRef.current?.parentElement;
      const scroller = container?.parentElement;
      if (!(node instanceof Text) || !container || !scroller) return;
      if (halfWidth === 'none' && fullWidth === 'none') {
        setMarks(NO_MARKS);
        return;
      }

      const view = scroller.getBoundingClientRect();
      const origin = container.getBoundingClientRect();
      const top = view.top - view.height * overscan;
      const bottom = view.bottom + view.height * overscan;
      coveredRef.current = { top: top - origin.top, bottom: bottom - origin.top };
      const range = { start: findOffsetBelow(node, top), end: findOffsetBelow(node, bottom) };
      const selection = {
        start: textareaRef.current?.selectionStart ?? 0,
        end: textareaRef.current?.selectionEnd ?? 0,
      };
      const spaces = findSpaces(node.data, range, { halfWidth, fullWidth }, selection);

      const draw = (offsets: number[], toPath: (x: number, y: number, rect: DOMRect) => string) =>
        offsets
          .slice(0, MAX_MARKS)
          .map((offset) => {
            const rect = getRect(node, offset);
            if (!rect || rect.width === 0) return '';
            return toPath(rect.left - origin.left, rect.top - origin.top, rect);
          })
          .join('');

      setMarks({
        dots: draw(
          spaces.halfWidth,
          (x, y, { width, height }) =>
            `M${(x + width / 2).toFixed(1)} ${(y + height / 2).toFixed(1)}h0`
        ),
        boxes: draw(spaces.fullWidth, (x, y, { width, height }) => {
          const inset = width * BOX_INSET;
          const size = width - inset * 2;
          const boxTop = y + (height - size) / 2;
          return `M${(x + inset).toFixed(1)} ${boxTop.toFixed(1)}h${size.toFixed(1)}v${size.toFixed(1)}h${(-size).toFixed(1)}z`;
        }),
      });
    },
    [halfWidth, fullWidth, textareaRef]
  );

  useLayoutEffect(() => {
    update(0);
    const timer = setTimeout(() => update(1), OVERSCAN_DELAY_MS);
    return () => clearTimeout(timer);
  }, [update, text, settings]);

  useEffect(() => {
    const container = textRef.current?.parentElement;
    const scroller = container?.parentElement;
    if (!container || !scroller) return;
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => update(1));
    };
    const handleScroll = () => {
      const { top, bottom } = coveredRef.current;
      const { scrollTop, clientHeight } = scroller;
      if (scrollTop < top || scrollTop + clientHeight > bottom) schedule();
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(container);
    observer.observe(scroller);
    scroller.addEventListener('scroll', handleScroll, { passive: true });
    const followsSelection = halfWidth === 'selection' || fullWidth === 'selection';
    if (followsSelection) document.addEventListener('selectionchange', schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      scroller.removeEventListener('scroll', handleScroll);
      document.removeEventListener('selectionchange', schedule);
    };
  }, [update, halfWidth, fullWidth]);

  return (
    <>
      <div ref={textRef} aria-hidden="true">{`${text}\n`}</div>
      <svg aria-hidden="true" className="native-whitespace">
        <path className="native-space-dots" d={marks.dots} />
        <path className="native-space-boxes" d={marks.boxes} />
      </svg>
    </>
  );
};
