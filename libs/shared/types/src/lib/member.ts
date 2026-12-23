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

/** What a member may do, in the order the API checks it. `verified_investor` arrives with Unit 19. */
export const ACCESS_LEVELS = ['signed_in', 'email_verified', 'founder', 'verified_investor'] as const;
export type AccessLevel = (typeof ACCESS_LEVELS)[number];

/** `GET /api/me` and the sign-in response: the member and their access levels. */
export interface MeView extends MemberView {
  access: AccessLevel[];
}
