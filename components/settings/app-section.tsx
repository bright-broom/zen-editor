import { useTranslation } from 'react-i18next';
import { Section } from '@/components/settings/fields';
import { Button } from '@/components/ui/button';
import { usePWA } from '@/hooks/platform/use-pwa';
import { isNativeApp } from '@/lib/native/platform';
import { FEEDBACK_URL, STORE_REVIEW_URL, STORE_URL } from '@/lib/constants';

const LINK_CLASS = 'text-primary underline underline-offset-4';

const InstallStatus = () => {
  const { t } = useTranslation();
  const { isInstalled, canPrompt, manualGuide, triggerInstall } = usePWA();

  if (isInstalled) return <p className="text-sm">{t('settings.app.installed')}</p>;
  if (canPrompt) {
    return (
      <Button size="sm" onClick={() => void triggerInstall()}>
        {t('install.button')}
      </Button>
    );
  }
  if (!manualGuide) {
    return <p className="text-sm text-muted-foreground">{t('settings.app.unavailable')}</p>;
  }
  const steps = t(`install.${manualGuide}`, { returnObjects: true }) as string[];
  return (
    <ol className="list-decimal space-y-1 pl-5 text-sm">
      {steps.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  );
};

export const AppSection = () => {
  const { t, i18n } = useTranslation();
  const { isInstalled, platform } = usePWA();
  const isWindows = platform === 'windows';

  return (
    <Section title={t('settings.app.title')}>
      {!isNativeApp && <InstallStatus />}
      <p className="flex flex-wrap gap-x-5 gap-y-2 pt-3 text-sm">
        {isWindows && !isInstalled && (
          <a href={STORE_URL} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
            {t('settings.app.store')}
          </a>
        )}
        {isWindows && (
          <a href={STORE_REVIEW_URL} className={LINK_CLASS}>
            {t('settings.app.review')}
          </a>
        )}
        {!isNativeApp && (
          <a
            href={i18n.language === 'ja' ? '/about/' : '/en/about/'}
            target="_blank"
            rel="noopener"
            className={LINK_CLASS}
          >
            {t('settings.app.about')}
          </a>
        )}
        <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
          {t('settings.app.feedback')}
        </a>
      </p>
    </Section>
  );
};
