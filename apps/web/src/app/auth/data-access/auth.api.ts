import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type {
  ApiData,
  MemberView,
  MeView,
  ResendVerificationRequest,
  SignInRequest,
  SignUpRequest,
  VerifyEmailRequest,
} from '@vb/shared-types';
import { type Observable, map } from 'rxjs';
import { skipAuthRedirect } from '../../core/http/skip-auth-redirect';

/** The public auth routes. A 401 here is an answer (wrong password), never an expired session. */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);

  signUp(body: SignUpRequest): Observable<MemberView> {
    return this.http
      .post<ApiData<MemberView>>('/api/auth/sign-up', body, skipAuthRedirect())
      .pipe(map((res) => res.data));
  }

  signIn(body: SignInRequest): Observable<MeView> {
    return this.http
      .post<ApiData<MeView>>('/api/auth/sign-in', body, skipAuthRedirect())
      .pipe(map((res) => res.data));
  }

  verifyEmail(body: VerifyEmailRequest): Observable<MemberView> {
    return this.http
      .post<ApiData<MemberView>>('/api/auth/verify-email', body, skipAuthRedirect())
      .pipe(map((res) => res.data));
  }

  /** Always 204, whether or not anything was sent. */
  resendVerification(body: ResendVerificationRequest): Observable<null> {
    return this.http
      .post<unknown>('/api/auth/verify-email/resend', body, skipAuthRedirect())
      .pipe(map(() => null));
  }
}
