import { APP_LANGUAGES, type AppLanguage } from '@vb/shared-util';

export const MEMBER_ROLES = ['founder', 'investor'] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

/** Language for the UI and emails. */
export const LOCALES = APP_LANGUAGES;
export type Locale = AppLanguage;

/** Body of `POST /api/auth/sign-up`. */
export interface SignUpRequest {
  role: MemberRole;
  /** As written on the ID card. */
  fullName: string;
  email: string;
  /** Cameroonian number; the API normalises it to E.164. */
  phone: string;
  password: string;
  locale: Locale;
}

/** A member as they see themselves. */
export interface MemberView {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  locale: Locale;
  emailVerified: boolean;
  roles: MemberRole[];
}
