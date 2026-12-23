import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton } from '@ionic/angular/ion-button';
import { IonContent } from '@ionic/angular/ion-content';
import { IonInput } from '@ionic/angular/ion-input';
import { IonRadio } from '@ionic/angular/ion-radio';
import { IonRadioGroup } from '@ionic/angular/ion-radio-group';
import { IonSpinner } from '@ionic/angular/ion-spinner';
import { TranslocoPipe } from '@jsverse/transloco';
import type { MemberRole } from '@vb/shared-types';
import { normaliseCameroonPhone } from '@vb/shared-util';
import { ApiError, toApiError } from '../../../core/http/api-error';
import { LanguageService } from '../../../core/i18n/language.service';
import { writePendingEmail } from '../../../core/session/pending-email';
import { AppBarComponent } from '../../../shared/app-bar/app-bar.component';
import { NoticeComponent, type NoticeTone } from '../../../shared/notice/notice.component';
import { AuthApi } from '../../data-access/auth.api';
import { applyFieldErrors } from '../../forms/apply-field-errors';
import { FieldErrorKeyPipe } from '../../forms/field-error-key.pipe';
import {
  PASSWORD_MAX_LENGTH,
  cameroonPhone,
  cleanText,
  emailField,
  lengthBetween,
  newPassword,
  requiredField,
} from '../../forms/field-validators';

interface PageNotice {
  tone: NoticeTone;
  key: string;
  retry: boolean;
}

/** Create account: role, full name, email, phone and password. Sign-up does not sign in. */
@Component({
  selector: 'vb-sign-up-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IonContent,
    IonInput,
    IonRadioGroup,
    IonRadio,
    IonButton,
    IonSpinner,
    TranslocoPipe,
    AppBarComponent,
    NoticeComponent,
    FieldErrorKeyPipe,
  ],
  templateUrl: './sign-up.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignUpPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly passwordMaxLength = PASSWORD_MAX_LENGTH;
  protected readonly busy = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly notice = signal<PageNotice | null>(null);
  protected readonly roleTouched = signal(false);

  protected readonly form = this.fb.group({
    role: this.fb.control<MemberRole | ''>('', [requiredField]),
    fullName: this.fb.control('', [requiredField, lengthBetween(2, 120)]),
    email: this.fb.control('', [requiredField, emailField]),
    phone: this.fb.control('', [requiredField, cameroonPhone]),
    password: this.fb.control('', [requiredField, newPassword]),
  });

  protected submit(): void {
    if (this.busy()) return;
    this.notice.set(null);
    this.roleTouched.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const value = this.form.getRawValue();
    if (value.role === '') return;
    const email = value.email.trim();
    this.busy.set(true);
    this.api
      .signUp({
        role: value.role,
        fullName: cleanText(value.fullName),
        email,
        phone: normaliseCameroonPhone(value.phone) ?? value.phone,
        password: value.password,
        locale: this.language.current(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          writePendingEmail(email.toLowerCase());
          void this.router.navigateByUrl('/verify-email');
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.showError(toApiError(error));
        },
      });
  }

  private showError(error: ApiError): void {
    if (error.code === 'auth.emailTaken') {
      this.form.controls.email.setErrors({ emailTaken: true });
      this.form.controls.email.markAsTouched();
      return;
    }
    if (error.code === 'validation.failed' && applyFieldErrors(this.form, error.fields) > 0) {
      this.roleTouched.set(true);
      return;
    }
    this.notice.set({ tone: 'error', key: error.messageKey, retry: error.kind === 'connection' });
  }
}
