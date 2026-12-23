import type { Route } from '@angular/router';
import { authRoutes } from './auth/auth.routes';
import { authGuard } from './core/session/auth.guard';
import { emailVerifiedGuard } from './core/session/email-verified.guard';
import { guestGuard } from './core/session/guest.guard';
import { landingGuard } from './core/session/landing.guard';

export const appRoutes: Route[] = [
  // `/` only redirects: home when signed in, otherwise Welcome.
  { path: '', pathMatch: 'full', canActivate: [landingGuard], children: [] },
  {
    path: 'welcome',
    canActivate: [guestGuard],
    loadComponent: () => import('./welcome/welcome.page').then((m) => m.WelcomePage),
  },
  ...authRoutes,
  {
    path: 'home',
    canActivate: [authGuard, emailVerifiedGuard],
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  { path: '**', redirectTo: '' },
];
