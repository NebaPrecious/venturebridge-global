import type { SignUpRequest } from '@vb/shared-types';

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
    email: `member${n}@example.com`,
    phone: `+2376000000${n}`,
    password: 'a long test passphrase',
    locale: 'fr',
    ...overrides,
  };
}
