import { useTranslation } from 'react-i18next';
import { CharacterCount } from '@/components/editor/status-bar';
import type { AppCommand, CommandMap } from '@/hooks/editor/use-commands';
import { cn } from '@/lib/utils';

const ACTION_IDS = ['newFile', 'openFile', 'find', 'undo', 'saveFile'] as const;

const ActionButton = ({ command, isPrimary }: { command: AppCommand; isPrimary: boolean }) => {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      aria-label={command.label}
      onClick={command.run}
      className={cn(
        'flex h-14 flex-1 flex-col items-center justify-center gap-1 text-2xs active:bg-foreground/[0.07]',
        isPrimary ? 'font-bold text-primary' : 'text-foreground/80'
      )}
    >
      <command.icon className="h-5 w-5" strokeWidth={isPrimary ? 2 : 1.75} aria-hidden="true" />
      {t(`toolbar.${command.id}`)}
    </button>
  );
};

export const MobileActionBar = ({ commands }: { commands: CommandMap }) => (
  <footer className="shrink-0 bg-background pb-[env(safe-area-inset-bottom)]">
    <p className="bg-background px-4 pb-1 text-right text-2xs text-muted-foreground">
      <CharacterCount />
    </p>
    <nav className="flex border-t">
      {ACTION_IDS.map((id) => (
        <ActionButton key={id} command={commands[id]} isPrimary={id === 'saveFile'} />
      ))}
    </nav>
  </footer>
);
