import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ToastAction } from '@/components/ui/toast';
import { toast } from '@/components/ui/use-toast';
import { usePWA } from '@/hooks/platform/use-pwa';

export const PwaNotices = () => {
  const { t } = useTranslation();
  const { isOnline, hasUpdate, applyUpdate } = usePWA();
  const wasOnlineRef = useRef(isOnline);

  useEffect(() => {
    if (wasOnlineRef.current === isOnline) return;
    wasOnlineRef.current = isOnline;
    toast({ title: t(isOnline ? 'pwa.online' : 'pwa.offline'), duration: 3000 });
  }, [isOnline, t]);

  useEffect(() => {
    if (!hasUpdate) return;
    toast({
      title: t('pwa.updateAvailable'),
      duration: Infinity,
      action: (
        <ToastAction altText={t('pwa.updateNow')} onClick={applyUpdate}>
          {t('pwa.updateNow')}
        </ToastAction>
      ),
    });
  }, [hasUpdate, applyUpdate, t]);

  return null;
};
