import type { SignUpRequest } from '@vb/shared-types';

/** Every e2e email uses this domain, so the tests can find and delete their own Mailpit messages. */
export const TEST_EMAIL_DOMAIN = 'e2e.example.com';

let counter = 0;

/** A valid sign-up body with invented data. Each call gets a fresh email and phone. */
export function validSignUp(
  overrides: Partial<Record<keyof SignUpRequest, unknown>> = {},
): Record<string, unknown> {
  counter += 1;
  const n = String(counter).padStart(2, '0');
  return {
    role: 'founder',
    fullName: `Test Member ${n}`,
    email: `member${n}.${Date.now().toString(36)}@${TEST_EMAIL_DOMAIN}`,
    phone: `+2376000000${n}`,
    password: 'a long test passphrase',
    locale: 'fr',
    ...overrides,
  };
}
