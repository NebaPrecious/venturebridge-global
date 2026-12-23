/** What an email token is for. `reset_password` arrives with password reset (Unit 06). */
export const EMAIL_TOKEN_PURPOSES = ['verify_email'] as const;
export type EmailTokenPurpose = (typeof EMAIL_TOKEN_PURPOSES)[number];

/** Body of `POST /api/auth/verify-email`: the token from the confirmation link. */
export interface VerifyEmailRequest {
  token: string;
}

/** Body of `POST /api/auth/verify-email/resend`. Always answered with 204. */
export interface ResendVerificationRequest {
  email: string;
}

/** Body of `POST /api/auth/sign-in`. */
export interface SignInRequest {
  email: string;
  password: string;
}
