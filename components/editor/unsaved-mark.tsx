import { useTranslation } from 'react-i18next';

export const UnsavedMark = () => {
  const { t } = useTranslation();
  return (
    <span
      role="img"
      aria-label={t('tabs.unsaved')}
      className="h-2 w-2 shrink-0 rounded-full bg-unsaved"
    />
  );
};
