import { inject } from '@angular/core';
import { type CanActivateFn, Router, type UrlTree } from '@angular/router';
import { SessionStore } from './session.store';

/** Pages that need a confirmed email. Use after authGuard. */
export const emailVerifiedGuard: CanActivateFn = async (): Promise<boolean | UrlTree> => {
  const session = inject(SessionStore);
  const router = inject(Router);
  await session.ensureLoaded();
  return session.isEmailVerified() ? true : router.parseUrl('/verify-email');
};
