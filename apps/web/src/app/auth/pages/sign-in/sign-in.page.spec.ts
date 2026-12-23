import { TestBed } from '@angular/core/testing';
import { failConnection, flushApiError } from '../../../../testing/http';
import { aMember } from '../../../../testing/members';
import { type PageTest, renderPage } from '../../../../testing/pages';
import { readPendingEmail, writePendingEmail } from '../../../core/session/pending-email';
import { SessionStore } from '../../../core/session/session.store';
import { SignInPage } from './sign-in.page';

describe('SignInPage', () => {
  let page: PageTest<SignInPage>;

  async function render(pendingEmail?: string): Promise<void> {
    localStorage.clear();
    sessionStorage.clear();
    if (pendingEmail) writePendingEmail(pendingEmail);
    page = await renderPage(SignInPage);
  }

  afterEach(() => {
    page.http.verify();
    TestBed.resetTestingModule();
  });

  async function signIn(): Promise<void> {
    await page.type('email', 'test.founder@example.com');
    await page.type('password', 'a long test passphrase');
    await page.submit();
  }

  const errorNotice = (): string => page.host.querySelector('vb-notice.notice-error')?.textContent ?? '';

  it('fills in the email used to sign up in this tab', async () => {
    await render('test.founder@example.com');

    expect((page.input('email') as unknown as { value: string }).value).toBe('test.founder@example.com');
  });

  it('asks for both fields and sends nothing when submitted empty', async () => {
    await render();
    await page.submit();

    expect(page.fieldError('email')).toBe('This field is required.');
    expect(page.fieldError('password')).toBe('This field is required.');
    page.http.expectNone('/api/auth/sign-in');
  });

  it('goes home after signing in with a confirmed email', async () => {
    await render('test.founder@example.com');
    await signIn();

    const request = page.http.expectOne({ method: 'POST', url: '/api/auth/sign-in' });
    expect(request.request.body).toEqual({
      email: 'test.founder@example.com',
      password: 'a long test passphrase',
    });
    request.flush({ data: aMember() });
    await page.settle();

    expect(TestBed.inject(SessionStore).isSignedIn()).toBe(true);
    expect(readPendingEmail()).toBeNull();
    expect(page.navigateByUrl).toHaveBeenCalledWith('/home', { replaceUrl: true });
  });

  it('goes to Check your inbox when the email is not confirmed yet', async () => {
    await render();
    await signIn();
    page.http.expectOne('/api/auth/sign-in').flush({ data: aMember({ emailVerified: false }) });
    await page.settle();

    expect(page.navigateByUrl).toHaveBeenCalledWith('/verify-email', { replaceUrl: true });
  });

  it.each([
    [401, 'auth.invalidCredentials', 'The email or password is incorrect.'],
    [429, 'auth.tooManyAttempts', 'Too many attempts. Wait 15 minutes, then try again.'],
    [403, 'auth.accountDisabled', 'This account has been disabled. Contact the VentureBridge Global team.'],
    [429, 'request.rateLimited', 'Too many requests. Wait a while, then try again.'],
    [500, 'server.unexpected', 'Something went wrong on our side. Please try again.'],
  ])('shows %s %s as a notice', async (status, code, message) => {
    await render();
    await signIn();
    flushApiError(page.http.expectOne('/api/auth/sign-in'), status, code);
    await page.settle();

    expect(errorNotice()).toContain(message);
    expect(page.navigateByUrl).not.toHaveBeenCalled();
  });

  it('offers Try again when offline', async () => {
    await render();
    await signIn();
    failConnection(page.http.expectOne('/api/auth/sign-in'));
    await page.settle();

    expect(errorNotice()).toContain('Not sent. Check your connection and try again.');
    page.button('Try again').click();
    await page.settle();
    page.http.expectOne('/api/auth/sign-in').flush({ data: aMember() });
  });

  it('puts the API field errors on the fields', async () => {
    await render();
    await signIn();
    flushApiError(page.http.expectOne('/api/auth/sign-in'), 400, 'validation.failed', { email: ['invalid'] });
    await page.settle();

    expect(page.fieldError('email')).toBe('Enter a valid email address, like name@example.com.');
    expect(errorNotice()).toBe('');
  });
});
