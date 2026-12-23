import type { Routes } from '@angular/router';
import { awaitingConfirmationGuard } from '../core/session/awaiting-confirmation.guard';
import { guestGuard } from '../core/session/guest.guard';
import { hasTokenGuard } from '../core/session/has-token.guard';

/** Signed-out screens, plus `/verify-email` (Confirm email with a token, Check your inbox without). */
export const authRoutes: Routes = [
  {
    path: 'sign-up',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/sign-up/sign-up.page').then((m) => m.SignUpPage),
  },
  {
    path: 'sign-in',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/sign-in/sign-in.page').then((m) => m.SignInPage),
  },
  {
    path: 'verify-email',
    canMatch: [hasTokenGuard],
    loadComponent: () => import('./pages/confirm-email/confirm-email.page').then((m) => m.ConfirmEmailPage),
  },
  {
    path: 'verify-email',
    canActivate: [awaitingConfirmationGuard],
    loadComponent: () => import('./pages/check-inbox/check-inbox.page').then((m) => m.CheckInboxPage),
  },
];
