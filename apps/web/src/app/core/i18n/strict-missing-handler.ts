import { Injectable, isDevMode } from '@angular/core';
import type { TranslocoMissingHandler } from '@jsverse/transloco';

/** A missing translation key is a bug: fail loudly in development, show the key in production. */
@Injectable({ providedIn: 'root' })
export class StrictMissingHandler implements TranslocoMissingHandler {
  handle(key: string): string {
    if (isDevMode()) {
      throw new Error(`Missing translation key: ${key}`);
    }
    return key;
  }
}
