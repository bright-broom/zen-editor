import { Columns2, FolderOpen, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { IconButton } from '@/components/ui/icon-button';
import type { AppCommand, CommandMap } from '@/hooks/editor/use-commands';
import { formatShortcut } from '@/lib/utils';

const CommandButton = ({ command }: { command: AppCommand }) => (
  <IconButton
    icon={command.icon}
    label={command.label}
    shortcut={command.shortcut}
    isActive={command.isActive}
    onClick={command.run}
  />
);

const TextButton = ({ command, icon: Icon }: { command: AppCommand; icon: typeof Save }) => {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      aria-label={command.label}
      title={command.shortcut && `${command.label} (${formatShortcut(command.shortcut)})`}
      onClick={command.run}
      className="hover-tint flex h-8 items-center gap-1.5 rounded-md px-2 text-[0.8125rem]"
    >
      <Icon className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
      {t(`toolbar.${command.id}`)}
    </button>
  );
};

const Separator = () => <span aria-hidden="true" className="mx-1.5 h-4 w-px bg-border" />;

export const Toolbar = ({ commands }: { commands: CommandMap }) => {
  const { t } = useTranslation();
  const splitCommands = [
    commands.splitVertical,
    commands.splitHorizontal,
    commands.closeSplit,
  ].filter(Boolean);

  return (
    <div
      role="toolbar"
      aria-label={t('accessibility.toolbar')}
      className="flex h-11 shrink-0 items-center border-b bg-background px-2"
    >
      <TextButton command={commands.openFile} icon={FolderOpen} />
      <TextButton command={commands.saveFile} icon={Save} />
      <Separator />
      <CommandButton command={commands.undo} />
      <CommandButton command={commands.redo} />
      <Separator />
      <CommandButton command={commands.find} />
      <CommandButton command={commands.outdent} />
      <CommandButton command={commands.indent} />
      <div className="flex-1" />
      <CommandButton command={commands.togglePreview} />
      <CommandButton command={commands.toggleDiff} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton icon={Columns2} label={t('toolbar.split')} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {splitCommands.map((command) => (
            <DropdownMenuItem key={command.id} onSelect={command.run}>
              <command.icon aria-hidden="true" />
              {command.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <CommandButton command={commands.toggleZenMode} />
      <Separator />
      <CommandButton command={commands.openCommands} />
      <CommandButton command={commands.openSettings} />
    </div>
  );
};
