import { TestBed } from '@angular/core/testing';
import { failConnection, flushApiError } from '../../../../testing/http';
import { aMember } from '../../../../testing/members';
import { type PageTest, renderPage } from '../../../../testing/pages';
import { writePendingEmail } from '../../../core/session/pending-email';
import { SessionStore } from '../../../core/session/session.store';
import { CheckInboxPage } from './check-inbox.page';
import type { MeView } from '@vb/shared-types';

describe('CheckInboxPage', () => {
  let page: PageTest<CheckInboxPage>;

  async function render(options: { me?: MeView; pendingEmail?: string } = {}): Promise<void> {
    localStorage.clear();
    sessionStorage.clear();
    if (options.pendingEmail) writePendingEmail(options.pendingEmail);
    page = await renderPage(CheckInboxPage, {
      before: () => {
        const session = TestBed.inject(SessionStore);
        if (options.me) session.set(options.me);
        else session.clear();
      },
    });
  }

  afterEach(() => {
    page.http.verify();
    TestBed.resetTestingModule();
  });

  it('names the address just used to sign up and resends to it', async () => {
    await render({ pendingEmail: 'test.founder@example.com' });

    expect(page.text()).toContain('We sent a confirmation link to test.founder@example.com.');
    expect(page.host.querySelector('ion-input')).toBeNull();

    page.button('Send the link again').click();
    await page.settle();
    const request = page.http.expectOne({ method: 'POST', url: '/api/auth/verify-email/resend' });
    expect(request.request.body).toEqual({ email: 'test.founder@example.com' });
  });

  it('asks for the address when it does not know it', async () => {
    await render();

    expect(page.text()).toContain('Enter the email address you signed up with');
    await page.submit();
    expect(page.fieldError('email')).toBe('This field is required.');
    page.http.expectNone('/api/auth/verify-email/resend');

    await page.type('email', 'test.founder@example.com');
    await page.submit();
    const request = page.http.expectOne('/api/auth/verify-email/resend');
    expect(request.request.body).toEqual({ email: 'test.founder@example.com' });
  });

  it('confirms the resend and counts down before the next one', async () => {
    await render({ pendingEmail: 'test.founder@example.com' });

    page.button('Send the link again').click();
    await page.settle();
    page.http.expectOne('/api/auth/verify-email/resend').flush(null, { status: 202, statusText: 'Accepted' });
    await page.settle();

    expect(page.text()).toContain('a new link is on its way');
    expect((page.button('Send again in 60 s') as unknown as { disabled: boolean }).disabled).toBe(true);

    await new Promise((resolve) => setTimeout(resolve, 1100));
    await page.settle();
    expect(page.button('Send again in 59 s')).toBeTruthy();

    page.fixture.destroy();
  });

  it('shows the rate-limit notice', async () => {
    await render({ pendingEmail: 'test.founder@example.com' });

    page.button('Send the link again').click();
    await page.settle();
    flushApiError(page.http.expectOne('/api/auth/verify-email/resend'), 429, 'request.rateLimited');
    await page.settle();

    expect(page.host.querySelector('vb-notice.notice-error')?.textContent).toContain('Too many requests.');
  });

  it('offers Try again when offline', async () => {
    await render({ pendingEmail: 'test.founder@example.com' });

    page.button('Send the link again').click();
    await page.settle();
    failConnection(page.http.expectOne('/api/auth/verify-email/resend'));
    await page.settle();

    page.button('Try again').click();
    await page.settle();
    page.http.expectOne('/api/auth/verify-email/resend');
  });

  describe('signed in, not confirmed', () => {
    const unconfirmed = aMember({ emailVerified: false });

    it('uses the account address and offers the confirmed check and sign out', async () => {
      await render({ me: unconfirmed });

      expect(page.text()).toContain('We sent a confirmation link to test.founder@example.com.');
      expect(page.button('I have confirmed my email')).toBeTruthy();
      expect(page.button('Sign out')).toBeTruthy();
    });

    it('says when the email is still not confirmed', async () => {
      await render({ me: unconfirmed });

      page.button('I have confirmed my email').click();
      await page.settle();
      page.http.expectOne('/api/me').flush({ data: unconfirmed });
      await page.settle();

      expect(page.host.querySelector('vb-notice.notice-warning')?.textContent).toContain(
        'Your email is not confirmed yet.',
      );
    });

    it('goes home once the email is confirmed', async () => {
      await render({ me: unconfirmed });

      page.button('I have confirmed my email').click();
      await page.settle();
      page.http.expectOne('/api/me').flush({ data: aMember() });
      await page.settle();

      expect(page.navigateByUrl).toHaveBeenCalledWith('/home', { replaceUrl: true });
    });

    it('signs out to Welcome', async () => {
      await render({ me: unconfirmed });

      page.button('Sign out').click();
      await page.settle();
      page.http.expectOne('/api/auth/sign-out').flush(null, { status: 204, statusText: '' });
      await page.settle();

      expect(TestBed.inject(SessionStore).isSignedIn()).toBe(false);
      expect(page.navigateByUrl).toHaveBeenCalledWith('/welcome', { replaceUrl: true });
    });
  });
});
