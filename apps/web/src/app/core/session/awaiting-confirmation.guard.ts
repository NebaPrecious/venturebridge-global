import { inject } from '@angular/core';
import { type CanActivateFn, Router, type UrlTree } from '@angular/router';
import { SessionStore } from './session.store';

/** Check your inbox: a member whose email is already confirmed has nothing to do here. */
export const awaitingConfirmationGuard: CanActivateFn = async (): Promise<boolean | UrlTree> => {
  const session = inject(SessionStore);
  const router = inject(Router);
  await session.ensureLoaded();
  return session.isEmailVerified() ? router.parseUrl('/home') : true;
};
