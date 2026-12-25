import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { WhitespaceLayer } from '@/components/editor/whitespace-layer';
import {
  countLines,
  getIndentEdits,
  getLineStart,
  getOutdentEdits,
  getPosition,
  applyTextEdits,
} from '@/lib/editor/lines';
import { NATIVE_MIN_FONT_SIZE, resolveFontFamily } from '@/lib/editor/fonts';
import type { TextEditor, TextRange } from '@/lib/editor/text-editor';
import { useEditorInstanceStore } from '@/lib/store/editor-instance-store';
import { useEditorStore } from '@/lib/store/editor-settings-store';
import { useFileStore } from '@/lib/store/file-store';

interface NativeEditorProps {
  paneId: string;
  fileId: string;
}

interface Highlights {
  ranges: TextRange[];
  activeIndex: number;
}

interface ViewState extends TextRange {
  scrollTop: number;
}

const REVEAL_POSITION = 0.3;
const viewStates = new Map<string, ViewState>();

const replaceRange = (
  textarea: HTMLTextAreaElement,
  { start, end }: TextRange,
  text: string
): void => {
  const previous = document.activeElement as HTMLElement | null;
  textarea.focus({ preventScroll: true });
  textarea.setSelectionRange(start, end);
  const isInserted = document.execCommand(text ? 'insertText' : 'delete', false, text);
  if (!isInserted) {
    textarea.setRangeText(text, start, end, 'end');
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }
  if (previous && previous !== textarea) previous.focus({ preventScroll: true });
};

const createNativeAdapter = (
  textarea: HTMLTextAreaElement,
  scroller: HTMLElement,
  setHighlights: (highlights: Highlights) => void
): TextEditor => {
  const getSelection = () => ({ start: textarea.selectionStart, end: textarea.selectionEnd });

  const revealLine = (offset: number): void => {
    const lineHeight = parseFloat(getComputedStyle(textarea).lineHeight);
    const { line } = getPosition(textarea.value, offset);
    scroller.scrollTop = line * lineHeight - scroller.clientHeight * REVEAL_POSITION;
  };

  const applyEdits: TextEditor['applyEdits'] = (edits) => {
    if (edits.length === 0) return;
    const start = Math.min(...edits.map((edit) => edit.start));
    const end = Math.max(...edits.map((edit) => edit.end));
    const local = edits.map((edit) => ({
      ...edit,
      start: edit.start - start,
      end: edit.end - start,
    }));
    replaceRange(textarea, { start, end }, applyTextEdits(textarea.value.slice(start, end), local));
  };

  const changeIndent = (getEdits: typeof getIndentEdits): void => {
    const selection = getSelection();
    const { tabSize } = useEditorStore.getState().settings;
    const edits = getEdits(textarea.value, selection, tabSize);
    if (edits.length === 0) return;
    const shift = (offset: number) =>
      edits.reduce((total, edit) => {
        if (edit.start > offset) return total;
        return total + edit.text.length - (Math.min(edit.end, offset) - edit.start);
      }, offset);
    applyEdits(edits);
    textarea.setSelectionRange(shift(selection.start), shift(selection.end));
  };

  return {
    getText: () => textarea.value,
    getSelection,
    select: ({ start, end }, options) => {
      textarea.setSelectionRange(start, end);
      if (options?.focus) textarea.focus({ preventScroll: true });
      requestAnimationFrame(() => {
        const mark = scroller.querySelector('.search-match-active');
        if (mark) mark.scrollIntoView({ block: 'center' });
        else revealLine(start);
      });
    },
    applyEdits,
    setHighlights: (ranges, activeIndex) => setHighlights({ ranges, activeIndex }),
    onScroll: (listener) => {
      const handleScroll = () => {
        const scrollable = scroller.scrollHeight - scroller.clientHeight;
        if (scrollable > 0) listener(scroller.scrollTop / scrollable);
      };
      scroller.addEventListener('scroll', handleScroll, { passive: true });
      return () => scroller.removeEventListener('scroll', handleScroll);
    },
    goToLine: (line) => {
      const offset = getLineStart(textarea.value, line);
      textarea.focus({ preventScroll: true });
      textarea.setSelectionRange(offset, offset);
      revealLine(offset);
    },
    undo: () => {
      textarea.focus({ preventScroll: true });
      document.execCommand('undo');
    },
    redo: () => {
      textarea.focus({ preventScroll: true });
      document.execCommand('redo');
    },
    indent: () => changeIndent(getIndentEdits),
    outdent: () => changeIndent(getOutdentEdits),
    focus: () => textarea.focus({ preventScroll: true }),
  };
};

const HighlightLayer = ({ text, ranges, activeIndex }: Highlights & { text: string }) => {
  const parts = useMemo(() => {
    let cursor = 0;
    return ranges.map((range) => {
      const before = text.slice(cursor, range.start);
      cursor = range.end;
      return { before, match: text.slice(range.start, range.end), start: range.start };
    });
  }, [text, ranges]);

  return (
    <div aria-hidden="true">
      {parts.map(({ before, match, start }, index) => (
        <span key={start}>
          {before}
          <mark className={index === activeIndex ? 'search-match-active' : 'search-match'}>
            {match}
          </mark>
        </span>
      ))}
    </div>
  );
};

const NativeTextarea = ({ paneId, fileId }: NativeEditorProps) => {
  const { t } = useTranslation();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const settings = useEditorStore((state) => state.settings);
  const content = useFileStore(
    (state) => state.files.find((file) => file.id === fileId)?.content ?? ''
  );
  const [initialContent] = useState(content);
  const [highlights, setHighlights] = useState<Highlights>({ ranges: [], activeIndex: -1 });
  const fontSize = Math.max(settings.fontSize, NATIVE_MIN_FONT_SIZE);

  useEffect(() => {
    const textarea = textareaRef.current;
    const scroller = scrollerRef.current;
    if (!textarea || !scroller) return;

    const report = () => {
      const { value, selectionStart, selectionEnd } = textarea;
      const { line, column } = getPosition(value, selectionEnd);
      const lineCount = countLines(value);
      useEditorInstanceStore.getState().setStatus({
        line,
        column,
        lineCount,
        charCount: value.length - (lineCount - 1),
        selectedCount: value.slice(selectionStart, selectionEnd).replace(/\n/g, '').length,
      });
    };
    const handleInput = () => {
      useFileStore.getState().updateFile(fileId, textarea.value);
      report();
    };
    const handleSelection = () => {
      if (document.activeElement === textarea) report();
    };

    const view = viewStates.get(fileId);
    if (view) {
      textarea.setSelectionRange(view.start, view.end);
      scroller.scrollTop = view.scrollTop;
    }
    report();
    textarea.addEventListener('input', handleInput);
    document.addEventListener('selectionchange', handleSelection);
    const unregister = useEditorInstanceStore
      .getState()
      .registerEditor(paneId, createNativeAdapter(textarea, scroller, setHighlights));

    return () => {
      viewStates.set(fileId, {
        start: textarea.selectionStart,
        end: textarea.selectionEnd,
        scrollTop: scroller.scrollTop,
      });
      textarea.removeEventListener('input', handleInput);
      document.removeEventListener('selectionchange', handleSelection);
      unregister();
    };
  }, [paneId, fileId]);

  return (
    <div
      ref={scrollerRef}
      className="h-full overflow-auto overscroll-contain bg-background"
      style={{
        fontSize,
        lineHeight: settings.lineHeight,
        fontFamily: resolveFontFamily(settings.fontFamily),
        tabSize: settings.tabSize,
      }}
    >
      <div className="native-editor" data-wrap={settings.wordWrap}>
        {highlights.ranges.length > 0 && <HighlightLayer text={content} {...highlights} />}
        <WhitespaceLayer text={content} textareaRef={textareaRef} />
        <textarea
          ref={textareaRef}
          defaultValue={initialContent}
          aria-label={t('accessibility.mainEditor')}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </div>
    </div>
  );
};

export const NativeEditor = ({ paneId, fileId }: NativeEditorProps) => {
  const revision = useFileStore(
    (state) => state.files.find((file) => file.id === fileId)?.revision ?? 0
  );
  return <NativeTextarea key={`${fileId}:${revision}`} paneId={paneId} fileId={fileId} />;
};
