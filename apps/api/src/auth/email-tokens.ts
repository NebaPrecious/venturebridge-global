import { createHash, randomBytes } from 'node:crypto';

/** 32 random bytes as base64url: always 43 characters. */
export const RAW_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export const VERIFY_EMAIL_TOKEN_TTL_HOURS = 24;

/** Seconds between two confirmation emails for one account. */
export const VERIFY_EMAIL_RESEND_COOLDOWN_SECONDS = 60;

/** A new token for an email link. Sent only in the email; never stored or logged. */
export function createRawToken(): string {
  return randomBytes(32).toString('base64url');
}

/** What is stored: the sha256 of the token, as lower-case hex. */
export function hashToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}
