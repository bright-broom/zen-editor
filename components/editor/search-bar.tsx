import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CaseSensitive,
  ChevronDown,
  ChevronRight,
  List,
  Regex,
  WholeWord,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
import { IconButton } from '@/components/ui/icon-button';
import { Button } from '@/components/ui/button';
import { useSearch } from '@/hooks/editor/use-search';
import { useDevice } from '@/hooks/platform/use-device';
import { getPosition } from '@/lib/editor/lines';
import { MAX_MATCHES } from '@/lib/editor/search';
import { getActiveEditor } from '@/lib/store/editor-instance-store';
import { useSearchStore } from '@/lib/store/search-store';
import { cn, safeLocalStorageGet, safeLocalStorageSet } from '@/lib/utils';

const HISTORY_KEY = 'zen-editor-search-history';
const HISTORY_LIST_ID = 'search-history';
const MAX_HISTORY = 20;
const MAX_LISTED = 100;
const PREVIEW_LENGTH = 80;

const INPUT_CLASS =
  'h-8 w-full min-w-0 rounded-md border border-input bg-background px-2.5 text-[0.8125rem] outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-1 focus:ring-ring';

const readHistory = (): string[] => {
  try {
    const value: unknown = JSON.parse(safeLocalStorageGet(HISTORY_KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
};

const ResultList = ({ onSelect }: { onSelect: (index: number) => void }) => {
  const matches = useSearchStore((state) => state.matches);
  const currentIndex = useSearchStore((state) => state.currentIndex);
  const results = useMemo(() => {
    const text = getActiveEditor()?.getText() ?? '';
    return matches.slice(0, MAX_LISTED).map(({ start }) => {
      const lineStart = text.lastIndexOf('\n', start - 1) + 1;
      const lineEnd = text.indexOf('\n', start);
      const preview = text.slice(lineStart, lineEnd === -1 ? undefined : lineEnd).trim();
      return { start, line: getPosition(text, start).line, preview };
    });
  }, [matches]);

  return (
    <ul className="max-h-36 overflow-y-auto border-t text-xs">
      {results.map(({ start, line, preview }, index) => (
        <li key={start}>
          <button
            type="button"
            aria-current={index === currentIndex}
            onClick={() => onSelect(index)}
            className={cn(
              'hover-tint flex w-full gap-3 px-3 py-1.5 text-left',
              index === currentIndex && 'bg-accent'
            )}
          >
            <span className="w-10 shrink-0 text-right tabular-nums text-muted-foreground">
              {line}
            </span>
            <span className="truncate">{preview.slice(0, PREVIEW_LENGTH)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
};

export const SearchBar = () => {
  const { t } = useTranslation();
  const { isPhone } = useDevice();
  const {
    query,
    replacement,
    isReplaceOpen,
    focusRequest,
    isRegex,
    isCaseSensitive,
    isWholeWord,
    matches,
    currentIndex,
    errorKey,
    update,
    close,
  } = useSearchStore(useShallow((state) => state));
  const { goTo, stepMatch, replaceCurrent, replaceAll } = useSearch();
  const inputRef = useRef<HTMLInputElement>(null);
  const [history, setHistory] = useState(readHistory);
  const [isListOpen, setIsListOpen] = useState(false);
  const hasMatches = matches.length > 0;
  const buttonSize = isPhone ? 'touch' : 'md';

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [focusRequest]);

  const rememberQuery = () => {
    if (!query || history[0] === query) return;
    const next = [query, ...history.filter((item) => item !== query)].slice(0, MAX_HISTORY);
    setHistory(next);
    safeLocalStorageSet(HISTORY_KEY, JSON.stringify(next));
  };

  const handleClose = () => {
    rememberQuery();
    close();
    getActiveEditor()?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') handleClose();
    else if (event.altKey && event.code === 'KeyC') update({ isCaseSensitive: !isCaseSensitive });
    else if (event.altKey && event.code === 'KeyW') update({ isWholeWord: !isWholeWord });
    else if (event.altKey && event.code === 'KeyR') update({ isRegex: !isRegex });
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  const handleSubmit = (event: KeyboardEvent, run: () => void) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    rememberQuery();
    run();
  };

  const options = [
    { key: 'isCaseSensitive', icon: CaseSensitive, isActive: isCaseSensitive, shortcut: 'Alt+C' },
    { key: 'isWholeWord', icon: WholeWord, isActive: isWholeWord, shortcut: 'Alt+W' },
    { key: 'isRegex', icon: Regex, isActive: isRegex, shortcut: 'Alt+R' },
  ] as const;

  const getStatus = (): string => {
    if (!query) return '';
    if (errorKey) return t(errorKey);
    if (!hasMatches) return t('search.empty');
    const total = matches.length >= MAX_MATCHES ? `${MAX_MATCHES}+` : matches.length;
    return `${currentIndex + 1} / ${total}`;
  };

  return (
    <div
      role="search"
      aria-label={t('search.title')}
      data-keep-focus
      onKeyDown={handleKeyDown}
      className="shrink-0 border-b bg-muted"
    >
      <div className="flex items-start gap-1 px-2 py-1.5">
        <IconButton
          icon={isReplaceOpen ? ChevronDown : ChevronRight}
          label={t('search.toggleReplace')}
          aria-expanded={isReplaceOpen}
          onClick={() => update({ isReplaceOpen: !isReplaceOpen })}
        />
        <div className="grid min-w-0 max-w-xl flex-1 gap-1.5">
          <div className="relative">
            <input
              ref={inputRef}
              value={query}
              list={HISTORY_LIST_ID}
              onChange={(event) => update({ query: event.target.value })}
              onBlur={rememberQuery}
              onKeyDown={(event) => handleSubmit(event, () => stepMatch(event.shiftKey ? -1 : 1))}
              placeholder={t('search.placeholder')}
              aria-label={t('search.placeholder')}
              aria-invalid={errorKey !== null}
              enterKeyHint="search"
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className={cn(INPUT_CLASS, 'pr-[5.5rem]', errorKey && 'border-destructive')}
            />
            <datalist id={HISTORY_LIST_ID}>
              {history.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
            <div className="absolute inset-y-0 right-1 flex items-center">
              {options.map(({ key, icon, isActive, shortcut }) => (
                <IconButton
                  key={key}
                  icon={icon}
                  label={t(`search.options.${key}`)}
                  shortcut={shortcut}
                  size="xs"
                  isActive={isActive}
                  onClick={() => update({ [key]: !isActive })}
                />
              ))}
            </div>
          </div>
          {isReplaceOpen && (
            <div className={cn('flex gap-1.5', isPhone && 'flex-wrap justify-end')}>
              <input
                value={replacement}
                onChange={(event) => update({ replacement: event.target.value })}
                onKeyDown={(event) =>
                  handleSubmit(event, event.ctrlKey || event.metaKey ? replaceAll : replaceCurrent)
                }
                placeholder={t('search.replacePlaceholder')}
                aria-label={t('search.replacePlaceholder')}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className={cn(INPUT_CLASS, isPhone && 'basis-full')}
              />
              <Button size="sm" variant="outline" disabled={!hasMatches} onClick={replaceCurrent}>
                {t('search.replace')}
              </Button>
              <Button size="sm" variant="outline" disabled={!hasMatches} onClick={replaceAll}>
                {t('search.replaceAll')}
              </Button>
            </div>
          )}
          {(isPhone || errorKey) && query && (
            <p
              className={cn(
                'text-xs text-muted-foreground',
                isPhone && isReplaceOpen && 'pointer-events-none -mt-7',
                errorKey && 'text-destructive'
              )}
            >
              {getStatus()}
            </p>
          )}
        </div>
        {!isPhone && !errorKey && (
          <span className="min-w-20 self-start px-2 py-2 text-xs tabular-nums text-muted-foreground">
            {getStatus()}
          </span>
        )}
        <div className={cn('flex shrink-0', isPhone && '-my-1.5')}>
          <IconButton
            icon={ArrowUp}
            label={t('search.previous')}
            shortcut="Shift+Enter"
            size={buttonSize}
            className={cn(isPhone && 'w-9')}
            disabled={!hasMatches}
            onClick={() => stepMatch(-1)}
          />
          <IconButton
            icon={ArrowDown}
            label={t('search.next')}
            shortcut="Enter"
            size={buttonSize}
            className={cn(isPhone && 'w-9')}
            disabled={!hasMatches}
            onClick={() => stepMatch(1)}
          />
          {!isPhone && (
            <IconButton
              icon={List}
              label={t('search.list')}
              isActive={isListOpen}
              disabled={!hasMatches}
              onClick={() => setIsListOpen(!isListOpen)}
            />
          )}
          <IconButton
            icon={X}
            label={t('common.close')}
            size={buttonSize}
            className={cn(isPhone && 'w-9')}
            onClick={handleClose}
          />
        </div>
      </div>
      {isListOpen && hasMatches && <ResultList onSelect={goTo} />}
    </div>
  );
};
