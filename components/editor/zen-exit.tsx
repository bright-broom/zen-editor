import { Minimize2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CharacterCount } from '@/components/editor/status-bar';
import { UnsavedMark } from '@/components/editor/unsaved-mark';
import { useFileStore } from '@/lib/store/file-store';
import { useViewStore } from '@/lib/store/view-store';

export const ZenExit = () => {
  const { t } = useTranslation();
  const toggleZenMode = useViewStore((state) => state.toggleZenMode);
  const isDirty = useFileStore((state) => state.getActiveFile()?.isDirty ?? false);

  return (
    <footer className="flex shrink-0 items-center justify-center gap-3 bg-background pb-[env(safe-area-inset-bottom)] text-xs text-muted-foreground">
      {isDirty && <UnsavedMark />}
      <CharacterCount />
      <button
        type="button"
        onClick={toggleZenMode}
        className="hover-tint flex h-11 items-center gap-1.5 rounded-md px-2 sm:h-9"
      >
        <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
        {t('zen.exit')}
      </button>
    </footer>
  );
};
