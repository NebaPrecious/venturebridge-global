import type { MeView } from '@vb/shared-types';

/** An invented, signed-in founder whose email is confirmed. */
export function aMember(overrides: Partial<MeView> = {}): MeView {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'test.founder@example.com',
    fullName: 'Test Founder',
    phone: '+237600000001',
    locale: 'en',
    emailVerified: true,
    roles: ['founder'],
    access: ['signed_in', 'email_verified', 'founder'],
    ...overrides,
  };
}
