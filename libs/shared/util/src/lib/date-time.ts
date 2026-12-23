import type { AppLanguage } from './language';

/** Every date and time is shown in Cameroon time. */
export const APP_TIME_ZONE = 'Africa/Douala';

const INTL_LOCALES: Record<AppLanguage, string> = { fr: 'fr-CM', en: 'en-GB' };

/** A long date and short time in Cameroon time, e.g. `23 décembre 2026 à 18:20` / `23 December 2026 at 18:20`. */
export function formatDateTime(date: Date, language: AppLanguage): string {
  return new Intl.DateTimeFormat(INTL_LOCALES[language], {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: APP_TIME_ZONE,
  }).format(date);
}
