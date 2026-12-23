/** The two languages VentureBridge Global supports in version 1. */
export const APP_LANGUAGES = ['fr', 'en'] as const;

export type AppLanguage = (typeof APP_LANGUAGES)[number];

export function isAppLanguage(value: unknown): value is AppLanguage {
  return value === 'fr' || value === 'en';
}

/**
 * Picks the language for a visit.
 * 1. A language the person chose before (stored) always wins.
 * 2. Otherwise the first French or English entry in the browser's language list (`fr-CM` → `fr`).
 * 3. Otherwise French, since most of Cameroon is francophone.
 */
export function pickInitialLanguage(stored: string | null, browserLanguages: readonly string[]): AppLanguage {
  if (isAppLanguage(stored)) {
    return stored;
  }

  for (const tag of browserLanguages) {
    const primary = tag.toLowerCase().split('-')[0];
    if (isAppLanguage(primary)) {
      return primary;
    }
  }

  return 'fr';
}
