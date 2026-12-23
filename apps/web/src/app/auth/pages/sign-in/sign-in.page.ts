import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton } from '@ionic/angular/ion-button';
import { IonContent } from '@ionic/angular/ion-content';
import { IonInput } from '@ionic/angular/ion-input';
import { IonSpinner } from '@ionic/angular/ion-spinner';
import { TranslocoPipe } from '@jsverse/transloco';
import { ApiError, toApiError } from '../../../core/http/api-error';
import { clearPendingEmail, readPendingEmail } from '../../../core/session/pending-email';
import { SessionStore } from '../../../core/session/session.store';
import { AppBarComponent } from '../../../shared/app-bar/app-bar.component';
import { NoticeComponent } from '../../../shared/notice/notice.component';
import { AuthApi } from '../../data-access/auth.api';
import { applyFieldErrors } from '../../forms/apply-field-errors';
import { FieldErrorKeyPipe } from '../../forms/field-error-key.pipe';
import { PASSWORD_MAX_LENGTH, emailField, requiredField } from '../../forms/field-validators';

/** Router state passed by Confirm email, so the address is filled in without putting it in the URL. */
export interface SignInState {
  email?: string;
}

function emailFromState(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !('email' in state)) return null;
  return typeof state.email === 'string' ? state.email : null;
}

@Component({
  selector: 'vb-sign-in-page',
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
  templateUrl: './sign-in.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignInPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(AuthApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly passwordMaxLength = PASSWORD_MAX_LENGTH;
  protected readonly busy = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly notice = signal<{ key: string; retry: boolean } | null>(null);

  protected readonly form = this.fb.group({
    email: this.fb.control(
      emailFromState(this.router.currentNavigation()?.extras.state) ?? readPendingEmail() ?? '',
      [requiredField, emailField],
    ),
    password: this.fb.control('', [requiredField]),
  });

  protected submit(): void {
    if (this.busy()) return;
    this.notice.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { email, password } = this.form.getRawValue();
    this.busy.set(true);
    this.api
      .signIn({ email: email.trim(), password })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (me) => {
          this.session.set(me);
          clearPendingEmail();
          void this.router.navigateByUrl(me.emailVerified ? '/home' : '/verify-email', { replaceUrl: true });
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.showError(toApiError(error));
        },
      });
  }

  private showError(error: ApiError): void {
    if (error.code === 'validation.failed' && applyFieldErrors(this.form, error.fields) > 0) return;
    this.notice.set({ key: error.messageKey, retry: error.kind === 'connection' });
  }
}
