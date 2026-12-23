import type { CookieOptions, Request, Response } from 'express';
import { createRawToken, RAW_TOKEN_PATTERN } from './tokens';

export const SESSION_COOKIE = '__Host-vb_session';
export const DEVICE_COOKIE = 'vb_device';

export const SESSION_TTL_DAYS = 30;
/** 400 days: the longest cookie lifetime browsers accept. */
const DEVICE_COOKIE_DAYS = 400;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Always Secure: browsers treat http://localhost as secure, so local development works without HTTPS.
 * `__Host-` requires Secure, Path=/ and no Domain.
 */
export function sessionCookieOptions(): CookieOptions {
  return { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: SESSION_TTL_DAYS * DAY_MS };
}

export function deviceCookieOptions(): CookieOptions {
  return { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: DEVICE_COOKIE_DAYS * DAY_MS };
}

export function setSessionCookie(res: Response, rawToken: string): void {
  res.cookie(SESSION_COOKIE, rawToken, sessionCookieOptions());
}

export function clearSessionCookie(res: Response): void {
  // Same name, path and flags as when it was set, or browsers keep the cookie.
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: true, sameSite: 'lax', path: '/' });
}

function readCookie(req: Request, name: string): string | undefined {
  const cookies: unknown = req.cookies;
  if (typeof cookies !== 'object' || cookies === null) return undefined;
  const value: unknown = (cookies as Record<string, unknown>)[name];
  return typeof value === 'string' ? value : undefined;
}

/** The raw session token from the cookie, if it is well-formed. */
export function readSessionToken(req: Request): string | undefined {
  const value = readCookie(req, SESSION_COOKIE);
  return value !== undefined && RAW_TOKEN_PATTERN.test(value) ? value : undefined;
}

/** The device ID from the vb_device cookie, or a new one (set on the response). */
export function readOrIssueDeviceId(req: Request, res: Response): string {
  const existing = readCookie(req, DEVICE_COOKIE);
  if (existing !== undefined && RAW_TOKEN_PATTERN.test(existing)) return existing;
  const deviceId = createRawToken();
  res.cookie(DEVICE_COOKIE, deviceId, deviceCookieOptions());
  return deviceId;
}
