import {
  type ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { provideTransloco, provideTranslocoMissingHandler } from '@jsverse/transloco';
import { APP_LANGUAGES } from '@vb/shared-util';
import { appRoutes } from './app.routes';
import { BundledTranslocoLoader } from './core/i18n/bundled-transloco-loader';
import { LanguageService } from './core/i18n/language.service';
import { StrictMissingHandler } from './core/i18n/strict-missing-handler';
import { ThemeService } from './core/theme/theme.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(appRoutes),
    // Material Design mode on every phone, so there is one look to design and test.
    provideIonicAngular({ mode: 'md' }),
    provideTransloco({
      config: {
        availableLangs: [...APP_LANGUAGES],
        defaultLang: 'fr',
        fallbackLang: 'fr',
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
        missingHandler: { useFallbackTranslation: false, logMissingKey: false },
      },
      loader: BundledTranslocoLoader,
    }),
    provideTranslocoMissingHandler(StrictMissingHandler),
    provideAppInitializer(() => {
      inject(ThemeService).init();
      return inject(LanguageService).init();
    }),
  ],
};
