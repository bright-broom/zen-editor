import { useEffect } from 'react';
import i18n from '@/lib/i18n';
import { useEditorStore } from '@/lib/store/editor-settings-store';

export const LanguageSync = () => {
  const language = useEditorStore((state) => state.settings.language);

  useEffect(() => {
    void i18n.changeLanguage(language);
    document.documentElement.lang = language;
  }, [language]);

  return null;
};
