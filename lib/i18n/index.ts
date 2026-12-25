import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { useEditorStore } from '@/lib/store/editor-settings-store';
import { en } from './translations/en';
import { ja } from './translations/ja';

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ja: { translation: ja },
  },
  lng: useEditorStore.getState().settings.language,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
