import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Sheet } from '@/components/ui/sheet';
import { COMMAND_CATEGORIES, type AppCommand, type CommandMap } from '@/hooks/editor/use-commands';
import { useDevice } from '@/hooks/platform/use-device';
import { getActiveEditor } from '@/lib/store/editor-instance-store';
import { useViewStore } from '@/lib/store/view-store';
import { cn, formatShortcut, wrapIndex } from '@/lib/utils';

const HIDDEN_IDS = new Set(['openCommands']);

const normalize = (value: string): string => value.normalize('NFKC').toLowerCase();

const findCommands = (commands: CommandMap, query: string): AppCommand[] => {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return COMMAND_CATEGORIES.flatMap((category) =>
    Object.values(commands).filter((command) => {
      if (command.category !== category || HIDDEN_IDS.has(command.id)) return false;
      const target = normalize(`${command.label} ${command.id}`);
      return words.every((word) => target.includes(word));
    })
  );
};

export const CommandPalette = ({ commands }: { commands: CommandMap }) => {
  const { t } = useTranslation();
  const { isPhone } = useDevice();
  const closePanel = useViewStore((state) => state.closePanel);
  const [query, setQuery] = useState(() => useViewStore.getState().commandQuery);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const lineMatch = /^[:：]\s*(\d*)$/.exec(query.normalize('NFKC'));
  const line = lineMatch?.[1] ? Number(lineMatch[1]) : null;
  const results = useMemo(
    () => (lineMatch ? [] : findCommands(commands, query)),
    [commands, lineMatch, query]
  );

  useEffect(() => {
    listRef.current?.querySelector('[data-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  const execute = (run: () => void) => {
    closePanel();
    requestAnimationFrame(run);
  };

  const submit = () => {
    if (line !== null) execute(() => getActiveEditor()?.goToLine(line));
    else if (results[selectedIndex]) execute(results[selectedIndex].run);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') submit();
    else if (event.key === 'ArrowDown') {
      setSelectedIndex(wrapIndex(selectedIndex + 1, results.length));
    } else if (event.key === 'ArrowUp') {
      setSelectedIndex(wrapIndex(selectedIndex - 1, results.length));
    } else return;
    event.preventDefault();
  };

  const isNumberEntry = lineMatch !== null;

  return (
    <Sheet
      title={t(isNumberEntry ? 'commands.goToLine' : 'palette.title')}
      placement="center"
      hideTitle
      onClose={closePanel}
    >
      <div className="sticky top-0 z-10 border-b bg-popover px-4 py-2.5">
        <input
          value={query}
          data-autofocus={!isPhone || isNumberEntry || undefined}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelectedIndex(0);
          }}
          onKeyDown={handleKeyDown}
          inputMode={isNumberEntry ? 'numeric' : undefined}
          enterKeyHint="go"
          placeholder={t('palette.placeholder')}
          aria-label={t('palette.placeholder')}
          autoComplete="off"
          spellCheck={false}
          className="h-8 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
      </div>
      {isNumberEntry ? (
        <button
          type="button"
          disabled={line === null}
          onClick={submit}
          className="hover-tint w-full px-4 py-4 text-left text-sm disabled:text-muted-foreground"
        >
          {line === null ? t('palette.enterLine') : t('palette.goToLine', { line })}
        </button>
      ) : (
        <div ref={listRef} className="p-2">
          {results.length === 0 && (
            <p className="px-3 py-6 text-sm text-muted-foreground">{t('palette.empty')}</p>
          )}
          {results.map((command, index) => {
            const startsGroup = command.category !== results[index - 1]?.category;
            return (
              <div key={command.id}>
                {startsGroup && (
                  <p className="px-3 pb-1 pt-3 text-xs text-muted-foreground">
                    {t(`palette.categories.${command.category}`)}
                  </p>
                )}
                <button
                  type="button"
                  aria-pressed={command.isActive}
                  data-selected={index === selectedIndex}
                  onClick={() => execute(command.run)}
                  onPointerMove={() => setSelectedIndex(index)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-md px-3 text-left text-sm',
                    isPhone ? 'h-12 active:bg-accent' : 'h-9',
                    !isPhone && index === selectedIndex && 'bg-accent'
                  )}
                >
                  <command.icon
                    className={cn(
                      'h-4 w-4 shrink-0 text-muted-foreground',
                      command.isActive && 'text-primary'
                    )}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="flex-1 truncate">{command.label}</span>
                  {command.isActive && (
                    <span className="text-xs text-primary">{t('palette.on')}</span>
                  )}
                  {!isPhone && command.shortcut && (
                    <kbd className="font-sans text-xs text-muted-foreground">
                      {formatShortcut(command.shortcut)}
                    </kbd>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </Sheet>
  );
};
