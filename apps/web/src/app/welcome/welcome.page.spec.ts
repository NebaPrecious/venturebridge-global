import { TestBed } from '@angular/core/testing';
import { type PageTest, renderPage } from '../../testing/pages';
import { WelcomePage } from './welcome.page';

describe('WelcomePage', () => {
  let page: PageTest<WelcomePage>;

  async function render(lang: 'en' | 'fr'): Promise<void> {
    localStorage.clear();
    page = await renderPage(WelcomePage, { lang });
  }

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('shows the English copy when the language is English', async () => {
    await render('en');

    expect(page.text()).toContain('Where promising ideas meet trusted investors.');
    expect(page.button('Create an account')).toBeTruthy();
    expect(page.button('Sign in')).toBeTruthy();
  });

  it('switches to French with the language switch', async () => {
    await render('en');

    page.button('FR').click();
    await page.settle();

    expect(page.button('Créer un compte')).toBeTruthy();
    expect(document.documentElement.lang).toBe('fr');
  });

  it('shows the brand name on two lines', async () => {
    await render('fr');

    const title = page.host.querySelector('h1');
    expect(title?.textContent).toContain('VentureBridge');
    expect(title?.querySelector('.title-accent')?.textContent).toBe('Global');
  });

  it('links its buttons to sign-up and sign-in', async () => {
    await render('en');

    page.button('Create an account').click();
    page.button('Sign in').click();
    await page.settle();

    expect(page.navigateByUrl.mock.calls.map(([url]) => String(url))).toEqual(['/sign-up', '/sign-in']);
  });

  it('uses the inverse language switch on the navy background', async () => {
    await render('en');

    expect(page.host.querySelector('vb-language-switch')?.classList).toContain('tone-inverse');
  });
});
