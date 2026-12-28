import type { ElementType, PointerEvent } from 'react';
import { ChevronDown, Space, SquareCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CommandMap } from '@/hooks/editor/use-commands';
import { getActiveEditor } from '@/lib/store/editor-instance-store';

const COMMAND_IDS = ['undo', 'redo', 'outdent', 'indent'] as const;
const SYMBOLS = ['# ', '- ', '- [ ] ', '> ', '`', '*', '|', '「」', '()', '　'];
const SYMBOL_ICONS: Record<string, ElementType> = { '- [ ] ': SquareCheck, '　': Space };

const SymbolLabel = ({ symbol }: { symbol: string }) => {
  const Icon = SYMBOL_ICONS[symbol];
  if (!Icon) return symbol.trim();
  return <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />;
};

const KEY_CLASS =
  'flex h-11 min-w-11 shrink-0 items-center justify-center px-2 text-base active:bg-foreground/[0.1]';

const insertSymbol = (symbol: string): void => {
  const editor = getActiveEditor();
  if (!editor) return;
  const { start, end } = editor.getSelection();
  editor.applyEdits([{ start, end, text: symbol }]);
  const isPair = symbol === '「」' || symbol === '()';
  if (isPair) editor.select({ start: start + 1, end: start + 1 }, { focus: true });
};

const keepKeyboardOpen = (event: PointerEvent) => event.preventDefault();

export const MobileKeyboardBar = ({ commands }: { commands: CommandMap }) => {
  const { t } = useTranslation();
  const { saveFile } = commands;

  return (
    <div
      role="toolbar"
      tabIndex={-1}
      aria-label={t('mobile.keyboardTools')}
      onPointerDown={keepKeyboardOpen}
      onMouseDown={(event) => event.preventDefault()}
      className="flex shrink-0 border-t bg-muted"
    >
      <div className="scrollbar-none flex min-w-0 flex-1 overflow-x-auto">
        {COMMAND_IDS.map((id) => {
          const { icon: Icon, label, run } = commands[id];
          return (
            <button key={id} type="button" aria-label={label} onClick={run} className={KEY_CLASS}>
              <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          );
        })}
        {SYMBOLS.map((symbol) => (
          <button
            key={symbol}
            type="button"
            aria-label={t('mobile.insert', {
              symbol: symbol === '　' ? t('editor.fullWidthSpace') : symbol.trim(),
            })}
            onClick={() => insertSymbol(symbol)}
            className={KEY_CLASS}
          >
            <SymbolLabel symbol={symbol} />
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-label={saveFile.label}
        onClick={saveFile.run}
        className={`${KEY_CLASS} border-l text-primary`}
      >
        <saveFile.icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={t('mobile.hideKeyboard')}
        onClick={() => (document.activeElement as HTMLElement | null)?.blur()}
        className={KEY_CLASS}
      >
        <ChevronDown className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
};
