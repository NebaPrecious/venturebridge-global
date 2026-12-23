import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { IonButton, IonContent, IonIcon } from '@ionic/angular';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type TranslationTree, loadTranslation } from '@vb/shared-i18n';
import { LanguageService } from '../core/i18n/language.service';
import { WelcomePage } from './welcome.page';

describe('WelcomePage', () => {
  let fixture: ComponentFixture<WelcomePage>;
  let host: HTMLElement;
  let en: TranslationTree;
  let fr: TranslationTree;

  beforeAll(async () => {
    en = await loadTranslation('en');
    fr = await loadTranslation('fr');
  });

  async function render(lang: 'en' | 'fr'): Promise<void> {
    localStorage.setItem('vb.lang', lang);
    await TestBed.inject(LanguageService).init();
    fixture = TestBed.createComponent(WelcomePage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function button(text: string): HTMLElement {
    const match = [...host.querySelectorAll<HTMLElement>('button, ion-button')].find(
      (el) => el.textContent.trim() === text,
    );
    if (!match) {
      throw new Error(`No button "${text}"`);
    }
    return match;
  }

  /** Lets the language switch finish (translation load, then re-render). */
  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [
        WelcomePage,
        TranslocoTestingModule.forRoot({
          langs: { en, fr },
          translocoConfig: { availableLangs: ['fr', 'en'], defaultLang: 'fr', reRenderOnLangChange: true },
          preloadLangs: true,
        }),
      ],
      providers: [provideRouter([])],
    });
    // Ionic's web components are not needed to test this page's own behaviour.
    TestBed.overrideComponent(WelcomePage, {
      remove: { imports: [IonContent, IonButton, IonIcon] },
      add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
    });
  });

  it('shows the English copy when the language is English', async () => {
    await render('en');

    expect(host.textContent).toContain('Where promising ideas meet trusted investors.');
    expect(button('Create an account')).toBeTruthy();
    expect(button('Sign in')).toBeTruthy();
    expect(button('EN').getAttribute('aria-pressed')).toBe('true');
  });

  it('switches to French when FR is tapped', async () => {
    await render('en');

    button('FR').click();
    await settle();

    expect(button('Créer un compte')).toBeTruthy();
    expect(button('FR').getAttribute('aria-pressed')).toBe('true');
    expect(button('EN').getAttribute('aria-pressed')).toBe('false');
    expect(document.documentElement.lang).toBe('fr');
    expect(localStorage.getItem('vb.lang')).toBe('fr');
  });

  it('shows the brand name on two lines', async () => {
    await render('fr');

    const title = host.querySelector('h1');
    expect(title?.textContent).toContain('VentureBridge');
    expect(title?.querySelector('.title-accent')?.textContent).toBe('Global');
  });

  it('does not navigate from either main button yet', async () => {
    await render('en');
    const router = TestBed.inject(Router);
    const navigate = jest.spyOn(router, 'navigate');
    const navigateByUrl = jest.spyOn(router, 'navigateByUrl');

    button('Create an account').click();
    button('Sign in').click();
    await fixture.whenStable();

    expect(navigate).not.toHaveBeenCalled();
    expect(navigateByUrl).not.toHaveBeenCalled();
  });
});
