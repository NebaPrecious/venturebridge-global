import type { AccessLevel, MemberRole, MemberView, MeView } from '@vb/shared-types';
import type { Locale } from '../generated/prisma/client';

/** The user fields the member view needs. Services select exactly these. */
export interface MemberRecord {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  locale: Locale;
  emailVerifiedAt: Date | null;
  founderProfile: { id: string } | null;
  investorProfile: { id: string } | null;
}

export const MEMBER_RECORD_SELECT = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  locale: true,
  emailVerifiedAt: true,
  founderProfile: { select: { id: true } },
  investorProfile: { select: { id: true } },
} as const;

/** A member as they see themselves. Built field by field: never spread or return the record. */
export function toMemberView(user: MemberRecord): MemberView {
  const roles: MemberRole[] = [];
  if (user.founderProfile) roles.push('founder');
  if (user.investorProfile) roles.push('investor');
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    locale: user.locale,
    emailVerified: user.emailVerifiedAt !== null,
    roles,
  };
}

/** The member and their access levels: GET /api/me and the sign-in response. Built field by field. */
export function toMeView(user: MemberRecord): MeView {
  const member = toMemberView(user);
  const access: AccessLevel[] = ['signed_in'];
  if (member.emailVerified) access.push('email_verified');
  if (user.founderProfile) access.push('founder');
  // verified_investor arrives with investor verification (Unit 19).
  return {
    id: member.id,
    email: member.email,
    fullName: member.fullName,
    phone: member.phone,
    locale: member.locale,
    emailVerified: member.emailVerified,
    roles: member.roles,
    access,
  };
}
