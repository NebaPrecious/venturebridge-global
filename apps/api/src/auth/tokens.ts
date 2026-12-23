import { createHash, randomBytes } from 'node:crypto';

/** 32 random bytes as base64url: always 43 characters. Used for email links, sessions and devices. */
export const RAW_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/** A new secret token. Sent to its owner only; never stored or logged. */
export function createRawToken(): string {
  return randomBytes(32).toString('base64url');
}

/** What is stored: the sha256 of a token (or other secret), as lower-case hex. */
export function hashToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}
