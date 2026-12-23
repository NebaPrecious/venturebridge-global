import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as argon2 from 'argon2';

const FILE = 'common-passwords.txt';

/**
 * The bundled list is next to the source in tests and development (`src/auth/data`),
 * and copied to `dist/apps/api/auth/data` by the build.
 */
function loadCommonPasswords(): ReadonlySet<string> {
  const candidates = [join(__dirname, 'data', FILE), join(__dirname, 'auth', 'data', FILE)];
  const path = candidates.find((candidate) => existsSync(candidate));
  if (!path) {
    throw new Error(`[PasswordPolicy] ${FILE} not found`);
  }
  const lines = readFileSync(path, 'utf8')
    .split('\n')
    .map((line) => line.trim().toLowerCase())
    .filter((line) => line.length > 0);
  return new Set(lines);
}

const COMMON_PASSWORDS = loadCommonPasswords();

export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;

/** Number of entries loaded, for tests. */
export function commonPasswordCount(): number {
  return COMMON_PASSWORDS.size;
}

export function isCommonPassword(password: string): boolean {
  return COMMON_PASSWORDS.has(password.toLowerCase());
}

export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

export function verifyPassword(hash: string, password: string): Promise<boolean> {
  return argon2.verify(hash, password);
}

/**
 * A fixed argon2id hash checked when the email is unknown, so an unknown email takes about as long
 * to refuse as a wrong password.
 */
export const DUMMY_PASSWORD_HASH: Promise<string> = hashPassword('vb-dummy-password-never-valid');
