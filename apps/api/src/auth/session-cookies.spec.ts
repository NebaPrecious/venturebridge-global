import { deviceCookieOptions, sessionCookieOptions } from './session-cookies';

describe('cookie options', () => {
  it('makes the session cookie HttpOnly, Secure, Lax, host-only and 30 days long', () => {
    expect(sessionCookieOptions()).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
  });

  it('keeps the device cookie for 400 days', () => {
    expect(deviceCookieOptions()).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 400 * 24 * 60 * 60 * 1000,
    });
  });
});
