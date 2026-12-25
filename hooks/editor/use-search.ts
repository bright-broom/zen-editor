import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
import { toast } from '@/components/ui/use-toast';
import {
  createSearchPattern,
  expandReplacement,
  findMatches,
  findNearestMatch,
} from '@/lib/editor/search';
import { useAnnouncerStore } from '@/lib/store/announcer-store';
import { getActiveEditor, useActiveEditor } from '@/lib/store/editor-instance-store';
import { useFileStore } from '@/lib/store/file-store';
import { useSearchStore } from '@/lib/store/search-store';
import { wrapIndex } from '@/lib/utils';

const SEARCH_DELAY_MS = 80;

const isSearchFocused = (): boolean => document.activeElement?.closest('[role="search"]') != null;

let runPendingSearch: (() => void) | null = null;

const refresh = (origin?: number): void => {
  const editor = getActiveEditor();
  const { query, isRegex, isCaseSensitive, isWholeWord, currentIndex, setResults } =
    useSearchStore.getState();
  if (!editor) return;
  if (!query) {
    editor.setHighlights([], -1);
    setResults({ matches: [], currentIndex: -1 });
    return;
  }
  const pattern = createSearchPattern(query, { isRegex, isCaseSensitive, isWholeWord });
  if ('errorKey' in pattern) {
    editor.setHighlights([], -1);
    setResults({ matches: [], currentIndex: -1, errorKey: pattern.errorKey });
    return;
  }
  const matches = findMatches(editor.getText(), pattern.regex);
  const index =
    origin === undefined
      ? Math.min(Math.max(currentIndex, 0), matches.length - 1)
      : findNearestMatch(matches, origin);
  editor.setHighlights(matches, index);
  setResults({ matches, currentIndex: index });
};

const goTo = (index: number): void => {
  const editor = getActiveEditor();
  const { matches, setResults } = useSearchStore.getState();
  if (!editor || matches.length === 0) return;
  const currentIndex = wrapIndex(index, matches.length);
  setResults({ matches, currentIndex });
  editor.setHighlights(matches, currentIndex);
  editor.select(matches[currentIndex]);
};

export const stepMatch = (step: 1 | -1): void => {
  if (runPendingSearch) runPendingSearch();
  else refresh();
  goTo(useSearchStore.getState().currentIndex + step);
};

export const useSearch = () => {
  const { t } = useTranslation();
  const editor = useActiveEditor();
  const activeFileId = useFileStore((state) => state.activeFileId);
  const content = useFileStore((state) => state.getActiveFile()?.content);
  const { query, isRegex, isCaseSensitive, isWholeWord } = useSearchStore(
    useShallow((state) => ({
      query: state.query,
      isRegex: state.isRegex,
      isCaseSensitive: state.isCaseSensitive,
      isWholeWord: state.isWholeWord,
    }))
  );
  const originRef = useRef(0);
  const announce = useAnnouncerStore((state) => state.announce);

  useEffect(() => {
    originRef.current = editor?.getSelection().start ?? 0;
  }, [editor, activeFileId]);

  useEffect(() => {
    const search = () => {
      clearTimeout(timer);
      runPendingSearch = null;
      refresh(originRef.current);
      const { matches, currentIndex } = useSearchStore.getState();
      if (isSearchFocused()) goTo(currentIndex);
      if (query) announce(t('search.found', { total: matches.length }));
    };
    const timer = setTimeout(search, SEARCH_DELAY_MS);
    runPendingSearch = search;
    return () => {
      clearTimeout(timer);
      runPendingSearch = null;
    };
  }, [editor, activeFileId, query, isRegex, isCaseSensitive, isWholeWord, announce, t]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!runPendingSearch) refresh();
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [content]);

  useEffect(() => () => editor?.setHighlights([], -1), [editor]);

  const replaceCurrent = useCallback(() => {
    refresh();
    const { matches, currentIndex, replacement } = useSearchStore.getState();
    const match = matches[currentIndex];
    const target = getActiveEditor();
    if (!match || !target) return;
    const text = expandReplacement(replacement, match.groups, isRegex);
    target.applyEdits([{ start: match.start, end: match.end, text }]);
    refresh(match.start + text.length);
    goTo(useSearchStore.getState().currentIndex);
  }, [isRegex]);

  const replaceAll = useCallback(() => {
    refresh();
    const { matches, replacement } = useSearchStore.getState();
    if (matches.length === 0) return;
    getActiveEditor()?.applyEdits(
      matches.map(({ start, end, groups }) => ({
        start,
        end,
        text: expandReplacement(replacement, groups, isRegex),
      }))
    );
    refresh();
    toast({ title: t('search.replaced', { total: matches.length }), duration: 2000 });
  }, [isRegex, t]);

  return { goTo, stepMatch, replaceCurrent, replaceAll };
};
