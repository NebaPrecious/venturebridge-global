import { TestBed } from '@angular/core/testing';
import { failConnection, flushApiError } from '../../../../testing/http';
import { type PageTest, renderPage } from '../../../../testing/pages';
import { readPendingEmail } from '../../../core/session/pending-email';
import { SignUpPage } from './sign-up.page';

describe('SignUpPage', () => {
  let page: PageTest<SignUpPage>;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    page = await renderPage(SignUpPage);
  });

  afterEach(() => {
    page.http.verify();
    TestBed.resetTestingModule();
  });

  const inputType = (): string => (page.input('password') as unknown as { type: string }).type;

  async function fillIn(): Promise<void> {
    page.host.querySelector<HTMLElement>('ion-radio[value="founder"]')?.click();
    await page.type('fullName', '  Test   Founder ');
    await page.type('email', ' Test.Founder@Example.com ');
    await page.type('phone', '+237 6 00 00 00 01');
    await page.type('password', 'a long test passphrase');
  }

  it('shows a message on every field and sends nothing when submitted empty', async () => {
    await page.submit();

    expect(page.text()).toContain('Choose founder or investor.');
    expect(page.fieldError('fullName')).toBe('This field is required.');
    expect(page.fieldError('email')).toBe('This field is required.');
    expect(page.fieldError('phone')).toBe('This field is required.');
    expect(page.fieldError('password')).toBe('This field is required.');
    page.http.expectNone('/api/auth/sign-up');
  });

  it('explains values the API would refuse', async () => {
    await page.type('fullName', 'A');
    await page.type('email', 'not-an-email');
    await page.type('phone', '12345');
    await page.type('password', 'short');
    await page.submit();

    expect(page.fieldError('fullName')).toBe('Enter your full name as written on your ID card.');
    expect(page.fieldError('email')).toBe('Enter a valid email address, like name@example.com.');
    expect(page.fieldError('phone')).toBe('Enter a Cameroonian number, like +237 6 77 12 34 56.');
    expect(page.fieldError('password')).toBe('Use at least 10 characters.');
  });

  it('creates the account, remembers the email for this tab and goes to Check your inbox', async () => {
    await fillIn();
    await page.submit();

    const request = page.http.expectOne({ method: 'POST', url: '/api/auth/sign-up' });
    expect(request.request.body).toEqual({
      role: 'founder',
      fullName: 'Test Founder',
      email: 'Test.Founder@Example.com',
      phone: '+237600000001',
      password: 'a long test passphrase',
      locale: 'en',
    });
    request.flush({ data: { email: 'test.founder@example.com' } }, { status: 201, statusText: 'Created' });
    await page.settle();

    expect(readPendingEmail()).toBe('test.founder@example.com');
    expect(page.navigateByUrl).toHaveBeenCalledWith('/verify-email');
  });

  it('sends once when the button is tapped twice', async () => {
    await fillIn();
    await page.submit();
    await page.submit();

    page.http.expectOne('/api/auth/sign-up').flush({ data: {} }, { status: 201, statusText: 'Created' });
  });

  it('marks the email field when the address is taken', async () => {
    await fillIn();
    await page.submit();
    flushApiError(page.http.expectOne('/api/auth/sign-up'), 409, 'auth.emailTaken');
    await page.settle();

    expect(page.fieldError('email')).toBe('An account already uses this email. Sign in instead.');
    expect(page.host.querySelector('vb-notice.notice-error')).toBeNull();
    expect(page.navigateByUrl).not.toHaveBeenCalled();
  });

  it('puts the API field errors on the fields', async () => {
    await fillIn();
    await page.submit();
    flushApiError(page.http.expectOne('/api/auth/sign-up'), 400, 'validation.failed', {
      password: ['common'],
    });
    await page.settle();

    expect(page.fieldError('password')).toBe('This password is too common. Choose another one.');
  });

  it('shows the connection notice with Try again when offline', async () => {
    await fillIn();
    await page.submit();
    failConnection(page.http.expectOne('/api/auth/sign-up'));
    await page.settle();

    expect(page.host.querySelector('vb-notice.notice-error')?.textContent).toContain(
      'Not sent. Check your connection and try again.',
    );

    page.button('Try again').click();
    await page.settle();
    page.http.expectOne('/api/auth/sign-up').flush({ data: {} }, { status: 201, statusText: 'Created' });
  });

  it('shows the rate-limit notice', async () => {
    await fillIn();
    await page.submit();
    flushApiError(page.http.expectOne('/api/auth/sign-up'), 429, 'request.rateLimited');
    await page.settle();

    expect(page.text()).toContain('Too many requests. Wait a while, then try again.');
    expect(() => page.button('Try again')).toThrow();
  });

  it('shows and hides the password', async () => {
    const toggle = page.button('Show');
    expect(page.aria(toggle, 'aria-label')).toBe('Show password');
    expect(inputType()).toBe('password');

    toggle.click();
    await page.settle();

    // Ionic copies the new aria values to its inner button on its next render, which jsdom does not run.
    expect(inputType()).toBe('text');
    expect(page.aria(page.button('Hide'), 'aria-pressed')).toBe('true');
  });
});
