'use client';

import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useEditorStore } from '@/lib/store';
import { useFileStore } from '@/lib/store/file-store';
import {
  ENCODING_LABELS,
  FILE_ENCODINGS,
  LINE_ENDINGS,
  LINE_ENDING_LABELS,
} from '@/lib/utils/editor/encoding';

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
      <button
        type="button"
        className="mochi-statusbar-item mochi-statusbar-item-clickable"
        aria-label={`${label}: ${labels[current]}`}
        title={label}
      >
        {labels[current]}
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" side="top">
      {values.map((value) => (
        <DropdownMenuItem
          key={value}
          onSelect={() => onSelect(value)}
          className={value === current ? 'text-xs font-semibold' : 'text-xs'}
          aria-current={value === current}
        >
          {labels[value]}
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
);

export const FileFormatMenus = () => {
  const { t } = useTranslation();
  const activeFileId = useFileStore((state) => state.activeFileId);
  const encoding = useFileStore(
    (state) => state.files.find((file) => file.id === state.activeFileId)?.encoding ?? 'utf-8'
  );
  const defaultLineEnding = useEditorStore((state) => state.settings.defaultLineEnding);
  const lineEnding = useFileStore(
    (state) =>
      state.files.find((file) => file.id === state.activeFileId)?.lineEnding ?? defaultLineEnding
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
        label={t('status.saveEncoding')}
        values={FILE_ENCODINGS}
        labels={ENCODING_LABELS}
        current={encoding}
        onSelect={(value) => setFileFormat(activeFileId, { encoding: value })}
      />
    </>
  );
};
