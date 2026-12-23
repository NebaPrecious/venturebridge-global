import { DOCUMENT } from '@angular/common';
import {
  type EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import { AngularDelegate, ConfigToken, provideComponentInputBinding } from '@ionic/angular/common';
import { type IonicConfig, initialize } from '@ionic/core/components';

/**
 * Ionic's `provideIonicAngular`, without importing the `@ionic/angular` package root.
 *
 * The root re-exports every component wrapper from one file. Importing anything from it on the first screen
 * puts every Ionic component used anywhere in the app into the initial bundle (about +285 kB). Components are
 * imported from their own entry points (`@ionic/angular/ion-button`, enforced by ESLint), and this replaces the
 * one root import that was left. It matches Ionic 9.1's `provideIonicAngular`, except that `ModalController`
 * and `PopoverController` are not provided: add them here when the first modal or popover arrives.
 */
export function provideIonic(config: IonicConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: ConfigToken, useValue: config },
    provideComponentInputBinding(),
    AngularDelegate,
    provideAppInitializer(() => {
      // Ionic hides custom elements until this class is set (the custom-elements build has no hydration).
      inject(DOCUMENT).documentElement.classList.add('ion-ce');
      initialize(config);
    }),
  ]);
}
