import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'vb.theme';

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

/**
 * Light / dark mode. Follows the phone setting until the person chooses (the toggle arrives in Unit 07).
 * The inline script in index.html applies a stored choice before the first paint; this service keeps it in step.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly window = this.document.defaultView;
  private readonly media = this.window?.matchMedia('(prefers-color-scheme: dark)') ?? null;
  private readonly systemDark = signal(this.media?.matches ?? false);

  readonly preference = signal<ThemePreference>(this.readStored());
  readonly resolved = computed<ResolvedTheme>(() => {
    const preference = this.preference();
    if (preference === 'system') {
      return this.systemDark() ? 'dark' : 'light';
    }
    return preference;
  });

  init(): void {
    this.media?.addEventListener('change', (event) => {
      this.systemDark.set(event.matches);
      this.apply();
    });
    this.apply();
  }

  setPreference(preference: ThemePreference): void {
    this.preference.set(preference);
    try {
      this.window?.localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      // Storage can be blocked (private mode). The choice still applies for this visit.
    }
    this.apply();
  }

  private readStored(): ThemePreference {
    try {
      const stored = this.window?.localStorage.getItem(STORAGE_KEY);
      return isThemePreference(stored) ? stored : 'system';
    } catch {
      return 'system';
    }
  }

  private apply(): void {
    const html = this.document.documentElement;
    const preference = this.preference();
    html.classList.toggle('vb-dark', preference === 'dark');
    html.classList.toggle('vb-light', preference === 'light');
    this.updateThemeColor();
  }

  /** Colours the phone's browser bar to match the navy Welcome panel in the current mode. */
  private updateThemeColor(): void {
    const colour = this.window
      ?.getComputedStyle(this.document.documentElement)
      .getPropertyValue('--vb-inverse')
      .trim();
    if (!colour) {
      return;
    }
    let meta = this.document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = this.document.createElement('meta');
      meta.name = 'theme-color';
      this.document.head.appendChild(meta);
    }
    meta.content = colour;
  }
}
