import type { MemberRole, MemberView } from '@vb/shared-types';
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
