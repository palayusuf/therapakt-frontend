import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Çeviri dosyalarını import et
import tr from './locales/tr.json';
import en from './locales/en.json';

const resources = {
  tr: {
    translation: tr
  },
  en: {
    translation: en
  }
};

i18n
  // Dil algılama
  .use(LanguageDetector)
  // React i18next'i bağla
  .use(initReactI18next)
  // i18n'i başlat
  .init({
    resources,
    fallbackLng: 'tr', // Varsayılan dil Türkçe
    debug: process.env.NODE_ENV === 'development',

    interpolation: {
      escapeValue: false, // React zaten XSS koruması sağlıyor
    },

    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
    },
  });

export default i18n;
