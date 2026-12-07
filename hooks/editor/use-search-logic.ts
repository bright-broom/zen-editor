'use client';

import { useCallback, useMemo, useRef } from 'react';
import type { editor } from 'monaco-editor';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/ui/use-toast';
import { useEditorInstanceStore } from '@/lib/store/editor-instance-store';
import { useSearchStore, type SearchMatch } from '@/lib/store/search-store';
import {
  validateSearchQuery,
  escapeRegExp,
  wrapIndex,
  updateDecorationCollection,
} from '@/lib/utils';
import { useAnnouncerStore } from '@/lib/store/announcer-store';

export interface SearchOptions {
  caseSensitive: boolean;
  useRegex: boolean;
  wholeWord: boolean;
}

/**
 * 検索文字列を構築するヘルパー関数
 * @param query 検索クエリ
 * @param isRegex 正規表現モードか
 * @param isWholeWord 単語全体マッチか
 * @param forRegexSearch 正規表現検索用にエスケープするか
 */
const buildSearchString = (
  query: string,
  isRegex: boolean,
  isWholeWord: boolean,
  forRegexSearch: boolean
): string => {
  if (isRegex) {
    return query;
  }
  if (isWholeWord) {
    return `\\b${escapeRegExp(query)}\\b`;
  }
  return forRegexSearch ? escapeRegExp(query) : query;
};

const buildReplacementText = (
  sourceText: string,
  query: string,
  replacement: string,
  isRegex: boolean,
  isWholeWord: boolean,
  isCaseSensitive: boolean
): string => {
  if (!isRegex) return replacement;

  try {
    const pattern = buildSearchString(query, isRegex, isWholeWord, true);
    const flags = isCaseSensitive ? '' : 'i';
    const regex = new RegExp(pattern, flags);
    const replaced = sourceText.replace(regex, replacement);
    return replaced === sourceText ? replacement : replaced;
  } catch {
    return replacement;
  }
};

const findMatchesInModel = (
  model: editor.ITextModel,
  searchString: string,
  isRegexMode: boolean,
  isCaseSensitive: boolean
) => {
  return model.findMatches(searchString, false, isRegexMode, isCaseSensitive, null, false);
};

export const useSearchLogic = (
  onSearch: (query: string, options: SearchOptions) => void,
  onReplace?: (query: string, replacement: string, options: SearchOptions) => void
) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { getEditorInstance } = useEditorInstanceStore();
  const {
    matches,
    currentMatchIndex,
    setMatches,
    setCurrentMatchIndex,
    setSearchTerm,
    isRegex,
    isCaseSensitive,
    isWholeWord,
    setIsRegex,
    setIsCaseSensitive,
    setIsWholeWord,
  } = useSearchStore();
  const announce = useAnnouncerStore((state) => state.announce);

  const decorationsCollectionRef = useRef<editor.IEditorDecorationsCollection | null>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const options: SearchOptions = useMemo(
    () => ({
      caseSensitive: isCaseSensitive,
      useRegex: isRegex,
      wholeWord: isWholeWord,
    }),
    [isCaseSensitive, isRegex, isWholeWord]
  );

  const applyHighlights = useCallback(
    (matchList: SearchMatch[], activeIndex: number) => {
      const editorInstance = getEditorInstance();
      if (!editorInstance) return;

      const decorations = matchList.map((match, index) => ({
        range: {
          startLineNumber: match.lineNumber,
          startColumn: match.startIndex,
          endLineNumber: match.lineNumber,
          endColumn: match.endIndex,
        },
        options: {
          inlineClassName: index === activeIndex ? 'search-match-active' : 'search-match-highlight',
        },
      }));

      updateDecorationCollection(decorationsCollectionRef, editorInstance, decorations);
    },
    [getEditorInstance]
  );

  const clearHighlights = useCallback(() => {
    if (decorationsCollectionRef.current) {
      decorationsCollectionRef.current.clear();
    }
  }, []);

  const goToMatch = useCallback(
    (index: number, targetMatches?: SearchMatch[]) => {
      const editor = getEditorInstance();
      if (!editor) return;

      const list = targetMatches || matches;
      if (list.length === 0) return;

      const safeIndex = wrapIndex(index, list.length);
      const match = list[safeIndex];

      editor.setSelection({
        startLineNumber: match.lineNumber,
        startColumn: match.startIndex,
        endLineNumber: match.lineNumber,
        endColumn: match.endIndex,
      });
      editor.revealLineInCenter(match.lineNumber);
      setCurrentMatchIndex(safeIndex);
      applyHighlights(list, safeIndex);
    },
    [applyHighlights, getEditorInstance, matches, setCurrentMatchIndex]
  );

  const performSearch = useCallback(
    (searchQuery: string, immediate = false, preferredIndex = 0) => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }

      const doSearch = () => {
        if (!searchQuery) {
          setMatches([]);
          setCurrentMatchIndex(-1);
          clearHighlights();
          return;
        }

        const validation = validateSearchQuery(searchQuery, isRegex);
        if (!validation.valid) {
          toast({
            title: t('error.fileError'),
            description: validation.error,
            variant: 'destructive',
          });
          setMatches([]);
          setCurrentMatchIndex(-1);
          clearHighlights();
          return;
        }

        const editor = getEditorInstance();
        if (!editor) return;

        const model = editor.getModel();
        if (!model) return;

        try {
          const isRegexMode = isRegex || isWholeWord;
          const searchString = buildSearchString(searchQuery, isRegex, isWholeWord, false);

          const foundMatches = findMatchesInModel(
            model,
            searchString,
            isRegexMode,
            isCaseSensitive
          );

          const parsedMatches = foundMatches.map((match) => ({
            lineNumber: match.range.startLineNumber,
            startIndex: match.range.startColumn,
            endIndex: match.range.endColumn,
            text: match.matches?.[0] || model.getValueInRange(match.range),
          }));

          setMatches(parsedMatches);
          setSearchTerm(searchQuery);

          if (parsedMatches.length > 0) {
            goToMatch(preferredIndex, parsedMatches);
            announce(t('search.found', { count: parsedMatches.length }));
          } else {
            setCurrentMatchIndex(-1);
            applyHighlights([], -1);
            announce(t('search.noResults'));
          }

          onSearch(searchQuery, options);
        } catch {
          // Invalid regex - ignore
        }
      };

      if (immediate) {
        doSearch();
      } else {
        searchTimeoutRef.current = setTimeout(doSearch, 100);
      }
    },
    [
      getEditorInstance,
      isRegex,
      isWholeWord,
      isCaseSensitive,
      setMatches,
      setSearchTerm,
      setCurrentMatchIndex,
      goToMatch,
      applyHighlights,
      clearHighlights,
      onSearch,
      options,
      toast,
      t,
      announce,
    ]
  );

  const handleNextMatch = useCallback(
    (query: string) => {
      if (matches.length === 0) {
        performSearch(query, true);
        return;
      }
      goToMatch(currentMatchIndex + 1);
    },
    [currentMatchIndex, goToMatch, matches.length, performSearch]
  );

  const handlePreviousMatch = useCallback(
    (query: string) => {
      if (matches.length === 0) {
        performSearch(query, true);
        return;
      }
      goToMatch(currentMatchIndex - 1);
    },
    [currentMatchIndex, goToMatch, matches.length, performSearch]
  );

  const handleReplace = useCallback(
    (query: string, replacement: string) => {
      if (!query) return;

      const editor = getEditorInstance();
      if (!editor) return;

      const model = editor.getModel();
      if (!model) return;

      const activeMatch = matches[currentMatchIndex];
      const targetRange = activeMatch
        ? {
            startLineNumber: activeMatch.lineNumber,
            startColumn: activeMatch.startIndex,
            endLineNumber: activeMatch.lineNumber,
            endColumn: activeMatch.endIndex,
          }
        : editor.getSelection();

      const isEmptyRange =
        targetRange &&
        targetRange.startLineNumber === targetRange.endLineNumber &&
        targetRange.startColumn === targetRange.endColumn;

      if (!targetRange || isEmptyRange) {
        handleNextMatch(query);
        return;
      }

      const sourceText = model.getValueInRange(targetRange);
      const replacementText = buildReplacementText(
        sourceText,
        query,
        replacement,
        isRegex,
        isWholeWord,
        isCaseSensitive
      );

      editor.executeEdits('replace', [{ range: targetRange, text: replacementText }]);

      if (onReplace) {
        onReplace(query, replacement, options);
      }

      const nextIndex = Math.max(0, currentMatchIndex);
      performSearch(query, true, nextIndex);
    },
    [
      getEditorInstance,
      onReplace,
      options,
      performSearch,
      handleNextMatch,
      matches,
      currentMatchIndex,
      isRegex,
      isWholeWord,
      isCaseSensitive,
    ]
  );

  const handleReplaceAll = useCallback(
    (query: string, replacement: string) => {
      if (!query) return;

      const editor = getEditorInstance();
      if (!editor) return;

      const model = editor.getModel();
      if (!model) return;

      const searchString = buildSearchString(query, isRegex, isWholeWord, true);
      const foundMatches = findMatchesInModel(model, searchString, true, isCaseSensitive);

      if (foundMatches.length === 0) return;

      const count = foundMatches.length;
      const edits = foundMatches.map((match) => ({
        range: match.range,
        text: buildReplacementText(
          model.getValueInRange(match.range),
          query,
          replacement,
          isRegex,
          isWholeWord,
          isCaseSensitive
        ),
      }));

      editor.executeEdits('replaceAll', edits);

      if (onReplace) {
        onReplace(query, replacement, options);
      }

      toast({
        title: t('search.replaced', { count }),
        duration: 2000,
      });

      performSearch(query, true);
    },
    [
      isRegex,
      isWholeWord,
      isCaseSensitive,
      getEditorInstance,
      onReplace,
      options,
      performSearch,
      toast,
      t,
    ]
  );

  const cleanup = useCallback(() => {
    clearHighlights();
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
  }, [clearHighlights]);

  const resetState = useCallback(() => {
    clearHighlights();
    setMatches([]);
    setCurrentMatchIndex(-1);
  }, [clearHighlights, setMatches, setCurrentMatchIndex]);

  return {
    matches,
    currentMatchIndex,
    options,
    isRegex,
    isCaseSensitive,
    isWholeWord,
    setIsRegex,
    setIsCaseSensitive,
    setIsWholeWord,
    performSearch,
    handleNextMatch,
    handlePreviousMatch,
    handleReplace,
    handleReplaceAll,
    goToMatch,
    cleanup,
    resetState,
  };
};
