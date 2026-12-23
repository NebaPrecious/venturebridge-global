import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton } from '@ionic/angular/ion-button';
import { IonContent } from '@ionic/angular/ion-content';
import { IonInput } from '@ionic/angular/ion-input';
import { IonSpinner } from '@ionic/angular/ion-spinner';
import { TranslocoPipe } from '@jsverse/transloco';
import { type Subscription, interval, take } from 'rxjs';
import { toApiError } from '../../../core/http/api-error';
import { readPendingEmail } from '../../../core/session/pending-email';
import { SessionStore } from '../../../core/session/session.store';
import { AppBarComponent } from '../../../shared/app-bar/app-bar.component';
import { NoticeComponent, type NoticeTone } from '../../../shared/notice/notice.component';
import { AuthApi } from '../../data-access/auth.api';
import { FieldErrorKeyPipe } from '../../forms/field-error-key.pipe';
import { emailField, requiredField } from '../../forms/field-validators';

/** Seconds between two sends, matching the API's cooldown. */
export const RESEND_COOLDOWN_SECONDS = 60;

interface PageNotice {
  tone: NoticeTone;
  key: string;
  retry: 'resend' | 'refresh' | 'signOut' | null;
}

/** `/verify-email` without a token: "Check your inbox", with resend. */
@Component({
  selector: 'vb-check-inbox-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IonContent,
    IonInput,
    IonButton,
    IonSpinner,
    TranslocoPipe,
    AppBarComponent,
    NoticeComponent,
    FieldErrorKeyPipe,
  ],
  templateUrl: './check-inbox.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckInboxPage {
  private readonly api = inject(AuthApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private cooldownTimer: Subscription | null = null;

  protected readonly isSignedIn = this.session.isSignedIn;
  /** The signed-in member's address, else the one just used to sign up, else none. */
  protected readonly knownEmail = computed(() => this.session.me()?.email ?? readPendingEmail());
  protected readonly busy = signal<'resend' | 'refresh' | 'signOut' | null>(null);
  protected readonly cooldown = signal(0);
  protected readonly notice = signal<PageNotice | null>(null);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly emailControl = this.fb.control('', [requiredField, emailField]);
  /** Wraps the email field so Enter sends the link; without a FormGroup, Enter submits the page natively. */
  protected readonly emailForm = this.fb.group({ email: this.emailControl });

  protected resend(): void {
    if (this.busy() !== null || this.cooldown() > 0) return;
    const known = this.knownEmail();
    if (known === null) {
      this.emailControl.markAsTouched();
      if (this.emailControl.invalid) return;
    }
    const email = known ?? this.emailControl.value.trim();
    this.notice.set(null);
    this.busy.set('resend');
    this.api
      .resendVerification({ email })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(null);
          this.notice.set({ tone: 'success', key: 'auth.checkInbox.sent', retry: null });
          this.startCooldown();
        },
        error: (error: unknown) => {
          this.busy.set(null);
          const apiError = toApiError(error);
          this.notice.set({
            tone: 'error',
            key: apiError.messageKey,
            retry: apiError.kind === 'connection' ? 'resend' : null,
          });
        },
      });
  }

  /** The member may have opened the link elsewhere (another browser or the mail app). */
  protected async checkConfirmed(): Promise<void> {
    if (this.busy() !== null) return;
    this.notice.set(null);
    this.busy.set('refresh');
    await this.session.refresh();
    this.busy.set(null);
    if (this.session.isEmailVerified()) {
      await this.router.navigateByUrl('/home', { replaceUrl: true });
    } else if (this.session.isSignedIn()) {
      this.notice.set({ tone: 'warning', key: 'auth.checkInbox.notYet', retry: null });
    } else {
      await this.router.navigateByUrl('/sign-in', { replaceUrl: true });
    }
  }

  protected async signOut(): Promise<void> {
    if (this.busy() !== null) return;
    this.notice.set(null);
    this.busy.set('signOut');
    try {
      await this.session.signOut();
      await this.router.navigateByUrl('/welcome', { replaceUrl: true });
    } catch (error: unknown) {
      const apiError = toApiError(error);
      this.notice.set({
        tone: 'error',
        key: apiError.messageKey,
        retry: apiError.kind === 'connection' ? 'signOut' : null,
      });
    } finally {
      this.busy.set(null);
    }
  }

  protected retry(action: PageNotice['retry']): void {
    if (action === 'resend') this.resend();
    if (action === 'signOut') void this.signOut();
  }

  private startCooldown(): void {
    this.cooldownTimer?.unsubscribe();
    this.cooldown.set(RESEND_COOLDOWN_SECONDS);
    this.cooldownTimer = interval(1000)
      .pipe(take(RESEND_COOLDOWN_SECONDS), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.cooldown.update((s) => s - 1);
      });
  }
}
