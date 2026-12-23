import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { type AppLanguage, pickInitialLanguage } from '@vb/shared-util';
import { firstValueFrom } from 'rxjs';

const STORAGE_KEY = 'vb.lang';

/** French / English for the whole app. A stored choice wins; otherwise the phone language; otherwise French. */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly document = inject(DOCUMENT);
  private readonly transloco = inject(TranslocoService);
  private readonly language = signal<AppLanguage>('fr');

  readonly current = this.language.asReadonly();

  /** Picks the first language and waits for its translations, so the first screen never shows raw keys. */
  async init(): Promise<void> {
    const browserLanguages = this.document.defaultView?.navigator.languages ?? [];
    const lang = pickInitialLanguage(this.readStored(), browserLanguages);
    await this.activate(lang);
  }

  async setLanguage(lang: AppLanguage): Promise<void> {
    try {
      this.document.defaultView?.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Storage can be blocked (private mode). The choice still applies for this visit.
    }
    await this.activate(lang);
  }

  private async activate(lang: AppLanguage): Promise<void> {
    await firstValueFrom(this.transloco.load(lang));
    this.transloco.setActiveLang(lang);
    this.document.documentElement.lang = lang;
    this.language.set(lang);
  }

  private readStored(): string | null {
    try {
      return this.document.defaultView?.localStorage.getItem(STORAGE_KEY) ?? null;
    } catch {
      return null;
    }
  }
}
