import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton } from '@ionic/angular/ion-button';
import { IonContent } from '@ionic/angular/ion-content';
import { IonRouterLink } from '@ionic/angular/ion-router-link';
import { TranslocoPipe } from '@jsverse/transloco';
import { LogoComponent } from '@vb/ui';
import { LanguageSwitchComponent } from '../shared/language-switch/language-switch.component';

/** The first screen: brand, tagline, the two entry buttons and the EN | FR switch. */
@Component({
  selector: 'vb-welcome-page',
  imports: [
    IonContent,
    IonButton,
    RouterLink,
    IonRouterLink,
    TranslocoPipe,
    LogoComponent,
    LanguageSwitchComponent,
  ],
  templateUrl: './welcome.page.html',
  styleUrl: './welcome.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelcomePage {}
