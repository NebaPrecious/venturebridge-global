import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IonBackButton } from '@ionic/angular/ion-back-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { chevronBack } from 'ionicons/icons';
import { LanguageSwitchComponent } from '../language-switch/language-switch.component';

addIcons({ chevronBack });

/** The 56 px top bar: optional back button, optional title, and the language switch. */
@Component({
  selector: 'vb-app-bar',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    TranslocoPipe,
    LanguageSwitchComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header class="app-bar">
      <ion-toolbar>
        @if (backHref(); as href) {
          <ion-buttons slot="start">
            <ion-back-button
              [defaultHref]="href"
              icon="chevron-back"
              text=""
              [attr.aria-label]="'common.back' | transloco"
            />
          </ion-buttons>
        }
        @if (titleKey(); as key) {
          <ion-title>{{ key | transloco }}</ion-title>
        }
        <vb-language-switch slot="end" tone="surface" />
      </ion-toolbar>
    </ion-header>
  `,
  styleUrl: './app-bar.component.scss',
})
export class AppBarComponent {
  /** Where the back button goes when there is no history. No back button when null. */
  readonly backHref = input<string | null>(null);
  readonly titleKey = input<string | null>(null);
}
