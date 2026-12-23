import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IonButton, IonContent, IonIcon } from '@ionic/angular';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { languageOutline } from 'ionicons/icons';
import type { AppLanguage } from '@vb/shared-util';
import { LogoComponent } from '@vb/ui';
import { LanguageService } from '../core/i18n/language.service';

// Register only the icons this page uses, so the rest of the set is not bundled.
addIcons({ languageOutline });

/**
 * The first screen: brand, tagline, the two entry buttons and the EN | FR switch.
 * "Create an account" and "Sign in" are not wired yet. Unit 05 connects them to their screens.
 */
@Component({
  selector: 'vb-welcome-page',
  imports: [IonContent, IonButton, IonIcon, TranslocoPipe, LogoComponent],
  templateUrl: './welcome.page.html',
  styleUrl: './welcome.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelcomePage {
  private readonly languageService = inject(LanguageService);

  protected readonly language = this.languageService.current;

  protected selectLanguage(lang: AppLanguage): void {
    void this.languageService.setLanguage(lang);
  }
}
