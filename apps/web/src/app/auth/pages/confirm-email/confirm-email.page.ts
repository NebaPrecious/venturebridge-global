import { Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { IonButton } from '@ionic/angular/ion-button';
import { IonContent } from '@ionic/angular/ion-content';
import { IonInput } from '@ionic/angular/ion-input';
import { IonSpinner } from '@ionic/angular/ion-spinner';
import { TranslocoPipe } from '@jsverse/transloco';
import { toApiError } from '../../../core/http/api-error';
import { readPendingEmail } from '../../../core/session/pending-email';
import { SessionStore } from '../../../core/session/session.store';
import { AppBarComponent } from '../../../shared/app-bar/app-bar.component';
import { NoticeComponent, type NoticeTone } from '../../../shared/notice/notice.component';
import { AuthApi } from '../../data-access/auth.api';
import { FieldErrorKeyPipe } from '../../forms/field-error-key.pipe';
import { emailField, requiredField } from '../../forms/field-validators';
import type { SignInState } from '../sign-in/sign-in.page';

/** 32 random bytes as base64url, as the API issues them. */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export type ConfirmState =
  | { kind: 'loading' }
  | { kind: 'connection' }
  | { kind: 'confirmed'; email: string }
  | { kind: 'used' }
  | { kind: 'expired' }
  | { kind: 'invalid' };

const STATE_BY_CODE: Partial<Record<string, 'used' | 'expired' | 'invalid'>> = {
  'auth.tokenUsed': 'used',
  'auth.tokenExpired': 'expired',
  'auth.tokenInvalid': 'invalid',
};

/** `/verify-email?token=…`: confirms the email once, then offers Sign in (or Continue when signed in). */
@Component({
  selector: 'vb-confirm-email-page',
  imports: [
    ReactiveFormsModule,
    IonContent,
    IonInput,
    IonButton,
    IonSpinner,
    TranslocoPipe,
    AppBarComponent,
    NoticeComponent,
    FieldErrorKeyPipe,
  ],
  templateUrl: './confirm-email.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmEmailPage implements OnInit {
  private readonly api = inject(AuthApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly destroyRef = inject(DestroyRef);
  private token = '';

  protected readonly state = signal<ConfirmState>({ kind: 'loading' });
  protected readonly isSignedIn = this.session.isSignedIn;
  protected readonly showsResend = computed(() => ['expired', 'invalid'].includes(this.state().kind));
  protected readonly showsSignIn = computed(() => ['confirmed', 'used'].includes(this.state().kind));
  protected readonly resendBusy = signal(false);
  protected readonly continueBusy = signal(false);
  protected readonly resendNotice = signal<{ tone: NoticeTone; key: string } | null>(null);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly emailControl = this.fb.control(this.session.me()?.email ?? readPendingEmail() ?? '', [
    requiredField,
    emailField,
  ]);
  /** A form needs a FormGroup for (ngSubmit); without one, Enter submits the page natively. */
  protected readonly resendForm = this.fb.group({ email: this.emailControl });

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token') ?? '';
    // Keep the token out of the address bar and history.
    this.location.replaceState('/verify-email');
    void this.session.ensureLoaded();
    if (TOKEN_PATTERN.test(this.token)) {
      this.confirm();
    } else {
      this.state.set({ kind: 'invalid' });
    }
  }

  protected confirm(): void {
    this.state.set({ kind: 'loading' });
    this.api
      .verifyEmail({ token: this.token })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (member) => {
          this.emailControl.setValue(member.email);
          this.state.set({ kind: 'confirmed', email: member.email });
        },
        error: (error: unknown) => {
          const apiError = toApiError(error);
          const kind =
            apiError.kind === 'connection' ? 'connection' : (STATE_BY_CODE[apiError.code] ?? 'invalid');
          this.state.set({ kind });
        },
      });
  }

  /** Signed in: reload the member (now confirmed) and go home. Signed out: sign in with the address filled in. */
  protected async next(): Promise<void> {
    if (this.isSignedIn()) {
      this.continueBusy.set(true);
      await this.session.refresh();
      this.continueBusy.set(false);
      await this.router.navigateByUrl('/home', { replaceUrl: true });
      return;
    }
    const current = this.state();
    const email = current.kind === 'confirmed' ? current.email : this.emailControl.value.trim();
    const state: SignInState = email === '' ? {} : { email };
    await this.router.navigateByUrl('/sign-in', { replaceUrl: true, state });
  }

  protected resend(): void {
    if (this.resendBusy()) return;
    this.emailControl.markAsTouched();
    if (this.emailControl.invalid) return;
    this.resendNotice.set(null);
    this.resendBusy.set(true);
    this.api
      .resendVerification({ email: this.emailControl.value.trim() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.resendBusy.set(false);
          this.resendNotice.set({ tone: 'success', key: 'auth.confirmEmail.sent' });
        },
        error: (error: unknown) => {
          this.resendBusy.set(false);
          this.resendNotice.set({ tone: 'error', key: toApiError(error).messageKey });
        },
      });
  }
}
