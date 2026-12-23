import { TestBed } from '@angular/core/testing';
import type { MeView } from '@vb/shared-types';
import { failConnection } from '../../testing/http';
import { aMember } from '../../testing/members';
import { type PageTest, renderPage } from '../../testing/pages';
import { SessionStore } from '../core/session/session.store';
import { HomePage } from './home.page';

describe('HomePage', () => {
  let page: PageTest<HomePage>;

  async function render(me: MeView, lang: 'en' | 'fr' = 'en'): Promise<void> {
    localStorage.clear();
    page = await renderPage(HomePage, {
      lang,
      before: () => {
        TestBed.inject(SessionStore).set(me);
      },
    });
  }

  afterEach(() => {
    page.http.verify();
    TestBed.resetTestingModule();
  });

  it('greets a founder by name', async () => {
    await render(aMember());

    expect(page.host.querySelector('h1')?.textContent.trim()).toBe('Hello, Test Founder');
    expect(page.host.querySelector('.vb-eyebrow')?.textContent.trim()).toBe('Founder');
  });

  it('greets an investor in French', async () => {
    await render(aMember({ fullName: 'Test Investor', roles: ['investor'] }), 'fr');

    expect(page.host.querySelector('h1')?.textContent.trim()).toBe('Bonjour Test Investor');
    expect(page.host.querySelector('.vb-eyebrow')?.textContent.trim()).toBe('Investisseur');
  });

  it('signs out to Welcome', async () => {
    await render(aMember());

    page.button('Sign out').click();
    await page.settle();
    page.http
      .expectOne({ method: 'POST', url: '/api/auth/sign-out' })
      .flush(null, { status: 204, statusText: '' });
    await page.settle();

    expect(TestBed.inject(SessionStore).isSignedIn()).toBe(false);
    expect(page.navigateByUrl).toHaveBeenCalledWith('/welcome', { replaceUrl: true });
  });

  it('stays signed in and offers Try again when offline', async () => {
    await render(aMember());

    page.button('Sign out').click();
    await page.settle();
    failConnection(page.http.expectOne('/api/auth/sign-out'));
    await page.settle();

    expect(TestBed.inject(SessionStore).isSignedIn()).toBe(true);
    expect(page.text()).toContain('Not sent. Check your connection and try again.');
    page.button('Try again').click();
    await page.settle();
    page.http.expectOne('/api/auth/sign-out').flush(null, { status: 204, statusText: '' });
  });
});
