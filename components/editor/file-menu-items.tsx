import { Copy, PencilLine, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useFileTabs } from '@/hooks/editor/use-file-tabs';
import { useFileStore } from '@/lib/store/file-store';

export const FileMenuItems = ({ fileId }: { fileId: string }) => {
  const { t } = useTranslation();
  const { closeFiles, duplicateFile, renameFile } = useFileTabs();
  const files = useFileStore((state) => state.files);
  const ids = files.map((file) => file.id);
  const index = ids.indexOf(fileId);
  const groups = [
    { key: 'closeLeft', ids: ids.slice(0, index) },
    { key: 'closeRight', ids: ids.slice(index + 1) },
    { key: 'closeOthers', ids: ids.filter((id) => id !== fileId) },
    { key: 'closeAll', ids },
  ];

  return (
    <>
      <DropdownMenuItem onSelect={() => renameFile(fileId)}>
        <PencilLine aria-hidden="true" />
        {t('tabs.rename')}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => duplicateFile(fileId)}>
        <Copy aria-hidden="true" />
        {t('tabs.duplicate')}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => closeFiles([fileId])}>
        <X aria-hidden="true" />
        {t('common.close')}
      </DropdownMenuItem>
      {files.length > 1 &&
        groups
          .filter((group) => group.ids.length > 0)
          .map((group) => (
            <DropdownMenuItem
              key={group.key}
              className="pl-9"
              onSelect={() => closeFiles(group.ids)}
            >
              {t(`tabs.${group.key}`, { total: group.ids.length })}
            </DropdownMenuItem>
          ))}
    </>
  );
};
