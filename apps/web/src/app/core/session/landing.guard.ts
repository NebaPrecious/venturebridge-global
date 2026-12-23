import { inject } from '@angular/core';
import { type CanActivateFn, Router, type UrlTree } from '@angular/router';
import { SessionStore } from './session.store';

/** `/`: home when signed in, otherwise the Welcome screen. */
export const landingGuard: CanActivateFn = async (): Promise<UrlTree> => {
  const session = inject(SessionStore);
  const router = inject(Router);
  await session.ensureLoaded();
  return router.parseUrl(session.isSignedIn() ? '/home' : '/welcome');
};
