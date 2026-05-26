export const DEFAULT_LANGUAGE = 'en';
export const LANGUAGE_STORAGE_KEY = 'rimenu.language';

export const supportedLanguages = [
  { label: 'English', value: 'en', shortLabel: 'EN' },
  { label: 'Українська', value: 'uk', shortLabel: 'UA' },
] as const;

export type SupportedLanguage = (typeof supportedLanguages)[number]['value'];

export function isSupportedLanguage(language: string | null): language is SupportedLanguage {
  return supportedLanguages.some((supportedLanguage) => supportedLanguage.value === language);
}

function getBrowserLanguage(): SupportedLanguage {
  const browserLanguages = window.navigator.languages?.length
    ? window.navigator.languages
    : [window.navigator.language];

  return browserLanguages.some((language) => language.toLowerCase().startsWith('uk'))
    ? 'uk'
    : DEFAULT_LANGUAGE;
}

export function getInitialLanguage(): SupportedLanguage {
  const storedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  return isSupportedLanguage(storedLanguage) ? storedLanguage : getBrowserLanguage();
}
