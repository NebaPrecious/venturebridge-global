import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { IonIcon } from '@ionic/angular/ion-icon';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { languageOutline } from 'ionicons/icons';
import type { AppLanguage } from '@vb/shared-util';
import { LanguageService } from '../../core/i18n/language.service';

addIcons({ languageOutline });

/** The EN | FR switch. `inverse` on the navy Welcome screen, `surface` in the app bar. */
@Component({
  selector: 'vb-language-switch',
  imports: [IonIcon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': "'tone-' + tone()" },
  template: `
    <div class="switch" role="group" [attr.aria-label]="'common.languageSwitch' | transloco">
      <ion-icon name="language-outline" aria-hidden="true" />
      <button
        type="button"
        class="option"
        [attr.aria-pressed]="language() === 'en'"
        [attr.aria-label]="'common.languageEnglish' | transloco"
        (click)="select('en')"
      >
        EN
      </button>
      <span class="divider" aria-hidden="true"></span>
      <button
        type="button"
        class="option"
        [attr.aria-pressed]="language() === 'fr'"
        [attr.aria-label]="'common.languageFrench' | transloco"
        (click)="select('fr')"
      >
        FR
      </button>
    </div>
  `,
  styleUrl: './language-switch.component.scss',
})
export class LanguageSwitchComponent {
  readonly tone = input<'inverse' | 'surface'>('surface');

  private readonly languageService = inject(LanguageService);

  protected readonly language = this.languageService.current;

  protected select(lang: AppLanguage): void {
    void this.languageService.setLanguage(lang);
  }
}
