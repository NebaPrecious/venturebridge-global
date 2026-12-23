import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { MeView } from '@vb/shared-types';
import { aMember } from '../../../testing/members';
import { authGuard } from './auth.guard';
import { awaitingConfirmationGuard } from './awaiting-confirmation.guard';
import { emailVerifiedGuard } from './email-verified.guard';
import { guestGuard } from './guest.guard';
import { hasTokenGuard } from './has-token.guard';
import { landingGuard } from './landing.guard';
import { SessionStore } from './session.store';

@Component({ template: '' })
class BlankPage {}

@Component({ template: '' })
class ConfirmPage {}

/** The real route table's guards, on blank pages. */
const routes = [
  { path: '', pathMatch: 'full' as const, canActivate: [landingGuard], children: [] },
  { path: 'welcome', canActivate: [guestGuard], component: BlankPage },
  { path: 'sign-in', canActivate: [guestGuard], component: BlankPage },
  { path: 'verify-email', canMatch: [hasTokenGuard], component: ConfirmPage },
  { path: 'verify-email', canActivate: [awaitingConfirmationGuard], component: BlankPage },
  { path: 'home', canActivate: [authGuard, emailVerifiedGuard], component: BlankPage },
];

describe('route guards', () => {
  async function landAt(url: string, me: MeView | null): Promise<string> {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const session = TestBed.inject(SessionStore);
    if (me) session.set(me);
    else session.clear();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    return TestBed.inject(Router).url;
  }

  const confirmed = aMember();
  const unconfirmed = aMember({ emailVerified: false });
  const people = { 'signed out': null, confirmed, unconfirmed } as const;

  it.each([
    ['/', 'signed out', '/welcome'],
    ['/', 'confirmed', '/home'],
    ['/', 'unconfirmed', '/verify-email'],
    ['/welcome', 'signed out', '/welcome'],
    ['/welcome', 'confirmed', '/home'],
    ['/sign-in', 'unconfirmed', '/verify-email'],
    ['/home', 'signed out', '/sign-in'],
    ['/home', 'unconfirmed', '/verify-email'],
    ['/home', 'confirmed', '/home'],
    ['/verify-email', 'signed out', '/verify-email'],
    ['/verify-email', 'unconfirmed', '/verify-email'],
    ['/verify-email', 'confirmed', '/home'],
  ] as const)('%s, %s, lands on %s', async (url, who, expected) => {
    expect(await landAt(url, people[who])).toBe(expected);
  });

  it('sends /verify-email with a token to the confirm page, whoever is signed in', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    TestBed.inject(SessionStore).set(confirmed);
    const harness = await RouterTestingHarness.create();

    const page = await harness.navigateByUrl('/verify-email?token=abc', ConfirmPage);

    expect(page).toBeInstanceOf(ConfirmPage);
  });
});
