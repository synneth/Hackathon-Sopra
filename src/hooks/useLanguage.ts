import { useSyncExternalStore } from 'react';
import { getLanguage, setLanguage, subscribeLanguage } from '../lib/language';
import type { Translations } from '../lib/i18n';
import type { Language } from '../types';

export function useLanguage(): { language: Language; setLanguage: (language: Language) => void; toggle: () => void } {
  const language = useSyncExternalStore(subscribeLanguage, getLanguage, getLanguage);
  return {
    language,
    setLanguage,
    toggle: () => setLanguage(language === 'en' ? 'no' : 'en'),
  };
}

export function useStrings<T>(strings: Translations<T>): T {
  const { language } = useLanguage();
  return strings[language];
}
