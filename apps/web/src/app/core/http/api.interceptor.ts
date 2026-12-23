import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError, timeout } from 'rxjs';
import { SessionStore } from '../session/session.store';
import { toApiError } from './api-error';
import { SKIP_AUTH_REDIRECT } from './skip-auth-redirect';

export const API_TIMEOUT_MS = 30_000;

/**
 * Every /api call: sends cookies, gives up after 30 s, and turns any failure into an ApiError.
 * An expired session goes to sign-in, and an unconfirmed email goes to /verify-email.
 */
export const apiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) return next(request);

  const router = inject(Router);
  const session = inject(SessionStore);

  return next(request.clone({ withCredentials: true })).pipe(
    timeout(API_TIMEOUT_MS),
    catchError((error: unknown) => {
      const apiError = toApiError(error);
      if (apiError.status === 401 && !request.context.get(SKIP_AUTH_REDIRECT)) {
        session.clear();
        void router.navigateByUrl('/sign-in');
      } else if (apiError.status === 403 && apiError.code === 'auth.emailNotVerified') {
        void router.navigateByUrl('/verify-email');
      }
      return throwError(() => apiError);
    }),
  );
};
