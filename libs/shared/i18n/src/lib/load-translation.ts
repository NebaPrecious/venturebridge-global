import type { AppLanguage } from '@vb/shared-util';

/** A translation file: nested objects whose leaves are strings. */
export interface TranslationTree {
  [key: string]: string | TranslationTree;
}

/** Loads the bundled translation file for a language. No network request is made. */
export async function loadTranslation(lang: AppLanguage): Promise<TranslationTree> {
  switch (lang) {
    case 'fr':
      return (await import('./fr.json')).default;
    case 'en':
      return (await import('./en.json')).default;
  }
}
