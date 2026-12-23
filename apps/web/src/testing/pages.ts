import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { Provider, Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type TranslationTree, loadTranslation } from '@vb/shared-i18n';
import type { AppLanguage } from '@vb/shared-util';
import { apiInterceptor } from '../app/core/http/api.interceptor';
import { LanguageService } from '../app/core/i18n/language.service';

let translations: Promise<Record<AppLanguage, TranslationTree>> | undefined;

/** Both languages' strings, loaded once per test file. */
function loadTranslations(): Promise<Record<AppLanguage, TranslationTree>> {
  translations ??= Promise.all([loadTranslation('en'), loadTranslation('fr')]).then(([en, fr]) => ({
    en,
    fr,
  }));
  return translations;
}

export interface PageTest<T> {
  fixture: ComponentFixture<T>;
  host: HTMLElement;
  http: HttpTestingController;
  navigateByUrl: jest.SpyInstance;
  /** Runs timers and promises, then change detection. */
  settle(): Promise<void>;
  /** The visible text of the page, with runs of white space collapsed. */
  text(): string;
  /** The first button (or ion-button) whose text is exactly this. */
  button(label: string): HTMLElement;
  /** An aria attribute of a button. Ionic moves aria attributes from ion-button to its inner button. */
  aria(button: HTMLElement, name: string): string | null;
  /** Submits the page's form, as Enter or the submit button would. */
  submit(index?: number): Promise<void>;
  /** Types into the ion-input bound to this control, as a person would. */
  type(control: string, value: string): Promise<void>;
  /** The ion-input bound to this control. */
  input(control: string): HTMLElement;
  /** The error message the ion-input shows, or null while the field is valid or untouched. */
  fieldError(control: string): string | null;
}

/** Renders a page with real translations, the API interceptor, a fake backend and a spied router. */
export async function renderPage<T>(
  page: Type<T>,
  options: { lang?: AppLanguage; providers?: Provider[]; before?: () => void } = {},
): Promise<PageTest<T>> {
  const langs = await loadTranslations();
  localStorage.setItem('vb.lang', options.lang ?? 'en');
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs,
        translocoConfig: { availableLangs: ['fr', 'en'], defaultLang: 'fr', reRenderOnLangChange: true },
        preloadLangs: true,
      }),
    ],
    providers: [
      provideRouter([]),
      provideHttpClient(withInterceptors([apiInterceptor])),
      provideHttpClientTesting(),
      ...(options.providers ?? []),
    ],
  });
  await TestBed.inject(LanguageService).init();
  const navigateByUrl = jest.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  options.before?.();

  const fixture = TestBed.createComponent(page);
  const host = fixture.nativeElement as HTMLElement;
  // Not fixture.whenStable(): while a request is open, the interceptor's 30 s timeout keeps the zone busy.
  const settle = async (): Promise<void> => {
    for (let round = 0; round < 3; round += 1) {
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
    }
  };
  fixture.detectChanges();
  await settle();

  const text = (el: Element): string => el.textContent.replace(/\s+/g, ' ').trim();
  const input = (control: string): HTMLElement => {
    const match = host.querySelector<HTMLElement>(`ion-input[formcontrolname="${control}"]`);
    if (!match) throw new Error(`No input "${control}"`);
    return match;
  };

  return {
    fixture,
    host,
    http: TestBed.inject(HttpTestingController),
    navigateByUrl,
    settle,
    text: () => text(host),
    button(label) {
      const match = [...host.querySelectorAll<HTMLElement>('button, ion-button')].find(
        (el) => text(el) === label,
      );
      if (!match) throw new Error(`No button "${label}"`);
      return match;
    },
    input,
    async type(control, value) {
      const native = input(control).querySelector('input');
      if (!native) throw new Error(`Input "${control}" has not rendered`);
      native.value = value;
      native.dispatchEvent(new Event('input', { bubbles: true }));
      await settle();
    },
    fieldError(control) {
      const el = input(control);
      // Angular's classes: Ionic copies them to its own ion-* classes a moment later, which jsdom does not wait for.
      const shown = el.classList.contains('ng-invalid') && el.classList.contains('ng-touched');
      return shown ? ((el as unknown as { errorText?: string }).errorText ?? null) : null;
    },
    aria(el, name) {
      return el.getAttribute(name) ?? el.shadowRoot?.querySelector('button')?.getAttribute(name) ?? null;
    },
    async submit(index = 0) {
      const form = host.querySelectorAll('form')[index];
      if (!form) throw new Error('No form');
      form.dispatchEvent(new Event('submit', { cancelable: true }));
      await settle();
    },
  };
}
