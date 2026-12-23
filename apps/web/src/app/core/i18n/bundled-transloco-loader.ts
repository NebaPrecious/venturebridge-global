import { Injectable } from '@angular/core';
import type { Translation, TranslocoLoader } from '@jsverse/transloco';
import { loadTranslation } from '@vb/shared-i18n';
import { isAppLanguage } from '@vb/shared-util';
import { from, type Observable } from 'rxjs';

/** Loads translations bundled with the app (libs/shared/i18n), so there is no network request. */
@Injectable({ providedIn: 'root' })
export class BundledTranslocoLoader implements TranslocoLoader {
  getTranslation(lang: string): Observable<Translation> {
    return from(loadTranslation(isAppLanguage(lang) ? lang : 'fr'));
  }
}
