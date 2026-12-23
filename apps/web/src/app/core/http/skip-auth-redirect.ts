import { HttpContext, HttpContextToken } from '@angular/common/http';

/** A 401 on this request is an expected answer, not an expired session: do not send the person to sign-in. */
export const SKIP_AUTH_REDIRECT = new HttpContextToken<boolean>(() => false);

export function skipAuthRedirect(): { context: HttpContext } {
  return { context: new HttpContext().set(SKIP_AUTH_REDIRECT, true) };
}
