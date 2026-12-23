import { inject } from '@angular/core';
import { type CanActivateFn, Router, type UrlTree } from '@angular/router';
import { SessionStore } from './session.store';

/** Welcome, sign-up and sign-in are for signed-out people. */
export const guestGuard: CanActivateFn = async (): Promise<boolean | UrlTree> => {
  const session = inject(SessionStore);
  const router = inject(Router);
  await session.ensureLoaded();
  if (!session.isSignedIn()) return true;
  return router.parseUrl(session.isEmailVerified() ? '/home' : '/verify-email');
};
