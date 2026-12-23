import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import type { MeView } from '@vb/shared-types';
import { failConnection, flushApiError } from '../../../../testing/http';
import { aMember } from '../../../../testing/members';
import { type PageTest, renderPage } from '../../../../testing/pages';
import { SessionStore } from '../../../core/session/session.store';
import { ConfirmEmailPage } from './confirm-email.page';

const TOKEN = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJ0123456';

describe('ConfirmEmailPage', () => {
  let page: PageTest<ConfirmEmailPage>;
  let replaceState: jest.SpyInstance;

  async function render(token: string | null, me: MeView | null = null): Promise<void> {
    localStorage.clear();
    sessionStorage.clear();
    page = await renderPage(ConfirmEmailPage, {
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(token === null ? {} : { token }) } },
        },
      ],
      before: () => {
        const session = TestBed.inject(SessionStore);
        if (me) session.set(me);
        else session.clear();
        replaceState = jest.spyOn(TestBed.inject(Location), 'replaceState');
      },
    });
  }

  afterEach(() => {
    page.http.verify();
    TestBed.resetTestingModule();
  });

  const heading = (): string => page.host.querySelector('h1')?.textContent.trim() ?? '';

  async function answer(respond: (request: ReturnType<PageTest<unknown>['http']['expectOne']>) => void) {
    const request = page.http.expectOne({ method: 'POST', url: '/api/auth/verify-email' });
    expect(request.request.body).toEqual({ token: TOKEN });
    respond(request);
    await page.settle();
  }

  it('removes the token from the address bar', async () => {
    await render(TOKEN);

    expect(replaceState).toHaveBeenCalledWith('/verify-email');
    expect(heading()).toBe('Confirming your email…');
    await answer((r) => {
      r.flush({ data: aMember() });
    });
  });

  it('confirms and offers Sign in with the address filled in', async () => {
    await render(TOKEN);
    await answer((r) => {
      r.flush({ data: aMember({ email: 'test.founder@example.com' }) });
    });

    expect(heading()).toBe('Your email is confirmed');
    expect(page.text()).toContain('Sign in to continue.');

    page.button('Sign in').click();
    await page.settle();
    expect(page.navigateByUrl).toHaveBeenCalledWith('/sign-in', {
      replaceUrl: true,
      state: { email: 'test.founder@example.com' },
    });
  });

  it('offers Continue to a signed-in member, after reloading them', async () => {
    await render(TOKEN, aMember({ emailVerified: false }));
    await answer((r) => {
      r.flush({ data: aMember() });
    });

    page.button('Continue').click();
    await page.settle();
    page.http.expectOne('/api/me').flush({ data: aMember() });
    await page.settle();

    expect(TestBed.inject(SessionStore).isEmailVerified()).toBe(true);
    expect(page.navigateByUrl).toHaveBeenCalledWith('/home', { replaceUrl: true });
  });

  it.each([
    ['auth.tokenUsed', 'This link was already used', true],
    ['auth.tokenExpired', 'This link has expired', false],
    ['auth.tokenInvalid', 'This link does not work', false],
  ])('shows %s', async (code, title, offersSignIn) => {
    await render(TOKEN);
    await answer((r) => {
      flushApiError(r, 400, code);
    });

    expect(heading()).toBe(title);
    // Used: probably confirmed already, so Sign in. Expired or invalid: the form for a new link.
    expect(page.host.querySelector('form') !== null).toBe(!offersSignIn);
    if (offersSignIn) expect(page.button('Sign in')).toBeTruthy();
    else expect(() => page.button('Sign in')).toThrow('No button');
  });

  it('never calls the API for a malformed token', async () => {
    await render('too-short');

    page.http.expectNone('/api/auth/verify-email');
    expect(heading()).toBe('This link does not work');
  });

  it('treats a missing token as malformed', async () => {
    await render(null);

    page.http.expectNone('/api/auth/verify-email');
    expect(heading()).toBe('This link does not work');
  });

  it('offers Try again when offline', async () => {
    await render(TOKEN);
    await answer((r) => {
      failConnection(r);
    });

    expect(page.text()).toContain('Not sent. Check your connection and try again.');
    page.button('Try again').click();
    await page.settle();
    await answer((r) => {
      r.flush({ data: aMember() });
    });

    expect(heading()).toBe('Your email is confirmed');
  });

  it('sends a new link from the expired state', async () => {
    await render(TOKEN);
    await answer((r) => {
      flushApiError(r, 400, 'auth.tokenExpired');
    });

    await page.type('email', 'test.founder@example.com');
    await page.submit();
    page.http
      .expectOne({ method: 'POST', url: '/api/auth/verify-email/resend' })
      .flush(null, { status: 202, statusText: 'Accepted' });
    await page.settle();

    expect(page.host.querySelector('vb-notice.notice-success')?.textContent).toContain(
      'a new link is on its way',
    );
  });
});
