import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { usePWA } from '@/hooks/platform/use-pwa';
import { safeLocalStorageGet, safeLocalStorageSet } from '@/lib/utils';

const VISITS_KEY = 'zen-editor-visits';
const DISMISSED_KEY = 'pwa-prompt-dismissed';
const SNOOZE_MS = 30 * 24 * 60 * 60 * 1000;
const MIN_VISITS = 2;

const isSnoozed = (): boolean =>
  Date.now() - Number(safeLocalStorageGet(DISMISSED_KEY) ?? 0) < SNOOZE_MS;

export const InstallBanner = () => {
  const { t } = useTranslation();
  const { canPrompt, triggerInstall } = usePWA();
  const [isDismissed, setIsDismissed] = useState(isSnoozed);
  const [visits] = useState(() => Number(safeLocalStorageGet(VISITS_KEY) ?? 0) + 1);

  useEffect(() => {
    safeLocalStorageSet(VISITS_KEY, String(visits));
  }, [visits]);

  if (!canPrompt || isDismissed || visits < MIN_VISITS) return null;

  const dismiss = () => {
    safeLocalStorageSet(DISMISSED_KEY, String(Date.now()));
    setIsDismissed(true);
  };

  return (
    <aside className="flex shrink-0 items-center gap-2 border-t bg-muted py-1.5 pl-4 pr-1.5 text-[0.8125rem]">
      <p className="min-w-0 flex-1">{t('install.message')}</p>
      <Button size="sm" onClick={() => void triggerInstall()}>
        {t('install.button')}
      </Button>
      <IconButton icon={X} label={t('common.close')} onClick={dismiss} />
    </aside>
  );
};
