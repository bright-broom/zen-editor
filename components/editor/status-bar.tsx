import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { AppCommand } from '@/hooks/editor/use-commands';
import { getLanguage } from '@/lib/editor/language';
import { useEditorInstanceStore } from '@/lib/store/editor-instance-store';
import { useEditorStore } from '@/lib/store/editor-settings-store';
import { useFileStore } from '@/lib/store/file-store';
import { cn } from '@/lib/utils';
import {
  ENCODING_LABELS,
  FILE_ENCODINGS,
  LINE_ENDINGS,
  LINE_ENDING_LABELS,
} from '@/lib/utils/editor/encoding';

const ITEM_CLASS = 'hover-tint h-6 rounded px-1.5';

interface FormatMenuProps<T extends string> {
  label: string;
  values: readonly T[];
  labels: Record<T, string>;
  current: T;
  onSelect: (value: T) => void;
}

const FormatMenu = <T extends string>({
  label,
  values,
  labels,
  current,
  onSelect,
}: FormatMenuProps<T>) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" className={ITEM_CLASS} aria-label={`${label}: ${labels[current]}`}>
        {labels[current]}
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" side="top">
      {values.map((value) => (
        <DropdownMenuItem
          key={value}
          aria-current={value === current}
          onSelect={() => onSelect(value)}
          className={cn(value === current && 'font-bold text-primary')}
        >
          {labels[value]}
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
);

const FileFormatMenus = () => {
  const { t } = useTranslation();
  const defaultLineEnding = useEditorStore((state) => state.settings.defaultLineEnding);
  const activeFileId = useFileStore((state) => state.activeFileId);
  const encoding = useFileStore((state) => state.getActiveFile()?.encoding ?? 'utf-8');
  const lineEnding = useFileStore(
    (state) => state.getActiveFile()?.lineEnding ?? defaultLineEnding
  );
  const setFileFormat = useFileStore((state) => state.setFileFormat);
  if (!activeFileId) return null;

  return (
    <>
      <FormatMenu
        label={t('status.lineEnding')}
        values={LINE_ENDINGS}
        labels={LINE_ENDING_LABELS}
        current={lineEnding}
        onSelect={(value) => setFileFormat(activeFileId, { lineEnding: value })}
      />
      <FormatMenu
        label={t('status.encoding')}
        values={FILE_ENCODINGS}
        labels={ENCODING_LABELS}
        current={encoding}
        onSelect={(value) => setFileFormat(activeFileId, { encoding: value })}
      />
    </>
  );
};

export const CharacterCount = () => {
  const { t } = useTranslation();
  const { lineCount, charCount, selectedCount } = useEditorInstanceStore((state) => state.status);
  return (
    <span className="tabular-nums">
      {selectedCount > 0
        ? t('status.selection', {
            selected: selectedCount.toLocaleString(),
            chars: charCount.toLocaleString(),
          })
        : t('status.document', {
            lines: lineCount.toLocaleString(),
            chars: charCount.toLocaleString(),
          })}
    </span>
  );
};

export const StatusBar = ({ goToLine }: { goToLine: AppCommand }) => {
  const { t } = useTranslation();
  const { line, column } = useEditorInstanceStore((state) => state.status);
  const language = useFileStore((state) => getLanguage(state.getActiveFile()?.name));

  return (
    <footer
      aria-label={t('accessibility.statusBar')}
      className="flex h-7 shrink-0 items-center gap-1 whitespace-nowrap border-t px-2 text-xs text-muted-foreground"
    >
      <CharacterCount />
      <span className="flex-1" />
      <button
        type="button"
        aria-label={goToLine.label}
        className={cn(ITEM_CLASS, 'tabular-nums')}
        onClick={goToLine.run}
      >
        {t('status.position', { line, column })}
      </button>
      <span className="px-1.5">{language}</span>
      <FileFormatMenus />
    </footer>
  );
};
