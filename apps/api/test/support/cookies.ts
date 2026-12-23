import type { Response } from 'supertest';

/** The Set-Cookie header lines of a response. */
export function setCookies(res: Response): string[] {
  const header: unknown = res.headers['set-cookie'];
  if (Array.isArray(header)) return header.filter((line): line is string => typeof line === 'string');
  return typeof header === 'string' ? [header] : [];
}

/** The Set-Cookie line for one cookie, if any. */
export function setCookieLine(res: Response, name: string): string | undefined {
  return setCookies(res).find((line) => line.startsWith(`${name}=`));
}

/** The value a response set for a cookie. Throws if it set none. */
export function cookieValue(res: Response, name: string): string {
  const line = setCookieLine(res, name);
  const value = line?.slice(name.length + 1).split(';')[0];
  if (!value) throw new Error(`No ${name} cookie set`);
  return value;
}
