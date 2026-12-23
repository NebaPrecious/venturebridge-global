import { TestBed } from '@angular/core/testing';
import { type PageTest, renderPage } from '../../../testing/pages';
import { LanguageSwitchComponent } from './language-switch.component';

describe('LanguageSwitchComponent', () => {
  let view: PageTest<LanguageSwitchComponent>;

  beforeEach(async () => {
    localStorage.clear();
    view = await renderPage(LanguageSwitchComponent, { lang: 'en' });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('marks the current language and labels the group', () => {
    expect(view.host.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Choose language');
    expect(view.button('EN').getAttribute('aria-pressed')).toBe('true');
    expect(view.button('FR').getAttribute('aria-pressed')).toBe('false');
    expect(view.button('FR').getAttribute('aria-label')).toBe('French');
  });

  it('switches to French and remembers it', async () => {
    view.button('FR').click();
    await view.settle();

    expect(view.button('FR').getAttribute('aria-pressed')).toBe('true');
    expect(view.button('EN').getAttribute('aria-label')).toBe('Anglais');
    expect(document.documentElement.lang).toBe('fr');
    expect(localStorage.getItem('vb.lang')).toBe('fr');
  });

  it('defaults to the surface tone', () => {
    expect(view.host.classList).toContain('tone-surface');
  });
});
