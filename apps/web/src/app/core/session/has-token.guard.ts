import { inject } from '@angular/core';
import { type CanMatchFn, Router } from '@angular/router';

/** `/verify-email?token=…` is Confirm email; without a token the same path is Check your inbox. */
export const hasTokenGuard: CanMatchFn = (): boolean => {
  const navigation = inject(Router).currentNavigation();
  return navigation?.extractedUrl.queryParamMap.has('token') === true;
};
