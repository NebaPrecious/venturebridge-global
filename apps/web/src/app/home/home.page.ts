import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton } from '@ionic/angular/ion-button';
import { IonContent } from '@ionic/angular/ion-content';
import { IonSpinner } from '@ionic/angular/ion-spinner';
import { TranslocoPipe } from '@jsverse/transloco';
import { toApiError } from '../core/http/api-error';
import { SessionStore } from '../core/session/session.store';
import { AppBarComponent } from '../shared/app-bar/app-bar.component';
import { NoticeComponent } from '../shared/notice/notice.component';

/** Placeholder until the role tabs arrive (Unit 07): a greeting and Sign out. */
@Component({
  selector: 'vb-home-page',
  imports: [IonContent, IonButton, IonSpinner, TranslocoPipe, AppBarComponent, NoticeComponent],
  template: `
    <vb-app-bar titleKey="home.title" />
    <ion-content>
      <div class="vb-page">
        @if (me(); as member) {
          <div class="vb-page-intro">
            <p class="vb-eyebrow">{{ roleKey() | transloco }}</p>
            <h1 class="vb-page-heading">{{ 'home.greeting' | transloco: { name: member.fullName } }}</h1>
          </div>
          <p class="vb-body">{{ 'home.text' | transloco }}</p>
        }
        @if (errorKey(); as key) {
          <vb-notice tone="error">
            {{ key | transloco }}
            @if (canRetry()) {
              <ion-button vbNoticeAction class="vb-button vb-button-ghost" size="small" (click)="signOut()">
                {{ 'common.tryAgain' | transloco }}
              </ion-button>
            }
          </vb-notice>
        }
        <ion-button
          class="vb-button vb-button-secondary"
          expand="block"
          [disabled]="busy()"
          [attr.aria-busy]="busy()"
          (click)="signOut()"
        >
          @if (busy()) {
            <ion-spinner name="crescent" [attr.aria-label]="'common.signOut' | transloco" />
          } @else {
            {{ 'common.signOut' | transloco }}
          }
        </ion-button>
      </div>
    </ion-content>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  protected readonly me = this.session.me;
  protected readonly roleKey = computed(() =>
    this.me()?.roles[0] === 'investor' ? 'home.roleInvestor' : 'home.roleFounder',
  );
  protected readonly busy = signal(false);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly canRetry = signal(false);

  protected async signOut(): Promise<void> {
    if (this.busy()) return;
    this.errorKey.set(null);
    this.busy.set(true);
    try {
      await this.session.signOut();
      await this.router.navigateByUrl('/welcome', { replaceUrl: true });
    } catch (error: unknown) {
      const apiError = toApiError(error);
      this.errorKey.set(apiError.messageKey);
      this.canRetry.set(apiError.kind === 'connection');
    } finally {
      this.busy.set(false);
    }
  }
}
