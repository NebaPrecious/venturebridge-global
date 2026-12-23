import enJson from './en.json';
import frJson from './fr.json';
import type { TranslationTree } from './load-translation';

/** The translation files, loaded synchronously. Used by the API for email copy. */
export const en: TranslationTree = enJson;
export const fr: TranslationTree = frJson;
