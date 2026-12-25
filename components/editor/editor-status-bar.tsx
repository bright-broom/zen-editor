'use client';

import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Command, Moon, Sun } from 'lucide-react';
import { formatShortcut, getDisplayFileName } from '@/lib/utils';
import { FileFormatMenus } from '@/components/editor/file-format-menu';

interface EditorStatusBarProps {
  activeFile?: { name?: string; isDirty?: boolean };
  statusInfo: {
    cursorLine: number;
    cursorColumn: number;
    language: string;
    lineCount: number;
    charCount: number;
    selectedCount: number;
  };
  resolvedTheme?: string;
  mounted: boolean;
  onOpenCommandPalette: () => void;
  onToggleTheme: () => void;
}

export const EditorStatusBar = memo(function EditorStatusBar({
  activeFile,
  statusInfo,
  resolvedTheme,
  mounted,
  onOpenCommandPalette,
  onToggleTheme,
}: EditorStatusBarProps) {
  const { t } = useTranslation();

  return (
    <div className="mochi-statusbar-modern flex-shrink-0 overflow-x-auto overflow-y-hidden safe-area-bottom hidden sm:flex">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="mochi-statusbar-item mochi-statusbar-item-clickable gap-1.5"
          title={`${t('accessibility.openCommandPalette')} (${formatShortcut('Mod+P')})`}
          aria-label={t('accessibility.openCommandPalette')}
        >
          <Command className="h-icon-xs w-icon-xs" strokeWidth={1.6} />
          <span className="truncate max-w-[180px] flex items-center gap-1.5 text-[11px]">
            {activeFile?.isDirty && <span className="w-1.5 h-1.5 rounded-full bg-foreground/65" />}
            {getDisplayFileName(activeFile?.name, t('status.untitled'))}
          </span>
        </button>

        <div className="h-3 w-px bg-border mx-1" />

        <div className="mochi-statusbar-item">
          <span className="mochi-statusbar-badge">{statusInfo.language}</span>
        </div>

        <FileFormatMenus />
      </div>

      <div className="flex items-center gap-1">
        <div className="mochi-statusbar-item gap-0.5 text-[11px] font-mono tabular-nums">
          <span className="text-foreground">{statusInfo.cursorLine}</span>
          <span className="text-muted-foreground">:</span>
          <span className="text-foreground">{statusInfo.cursorColumn}</span>
        </div>

        <div className="h-3 w-px bg-border mx-1" />

        <div className="mochi-statusbar-item text-[11px] font-mono tabular-nums">
          <span>
            {statusInfo.selectedCount > 0
              ? t('status.selection', {
                  selected: statusInfo.selectedCount.toLocaleString(),
                  chars: statusInfo.charCount.toLocaleString(),
                })
              : t('status.document', {
                  lines: statusInfo.lineCount.toLocaleString(),
                  chars: statusInfo.charCount.toLocaleString(),
                })}
          </span>
        </div>

        <div className="h-3 w-px bg-border mx-1" />

        <button
          type="button"
          onClick={onToggleTheme}
          className="mochi-statusbar-item mochi-statusbar-item-clickable"
          aria-label={t('accessibility.toggleTheme')}
        >
          {mounted &&
            (resolvedTheme === 'dark' ? (
              <Moon className="h-icon-xs w-icon-xs" strokeWidth={1.6} aria-hidden="true" />
            ) : (
              <Sun className="h-icon-xs w-icon-xs" strokeWidth={1.6} aria-hidden="true" />
            ))}
        </button>
      </div>
    </div>
  );
});
