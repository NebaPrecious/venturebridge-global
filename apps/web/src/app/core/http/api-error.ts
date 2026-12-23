import { HttpErrorResponse } from '@angular/common/http';
import type { ApiErrorBody, FieldErrorCode } from '@vb/shared-types';
import { TimeoutError } from 'rxjs';

/** API error codes that have their own message under `errors.<code>`. Any other code shows `errors.generic`. */
export const KNOWN_ERROR_CODES = [
  'auth.invalidCredentials',
  'auth.tooManyAttempts',
  'auth.accountDisabled',
  'auth.emailTaken',
  'auth.tokenInvalid',
  'auth.tokenUsed',
  'auth.tokenExpired',
  'auth.unauthenticated',
  'auth.emailNotVerified',
  'request.rateLimited',
  'request.originNotAllowed',
  'validation.failed',
  'server.unexpected',
] as const;

export type FieldErrors = Partial<Record<string, FieldErrorCode[]>>;

/** Every failed API call, as pages see it. Connection failures (offline, timeout) are their own kind. */
export class ApiError extends Error {
  constructor(
    readonly kind: 'connection' | 'http',
    readonly status: number,
    readonly code: string,
    readonly fields: FieldErrors,
    readonly messageKey: string,
  ) {
    super(code);
    this.name = 'ApiError';
  }
}

function isApiErrorBody(body: unknown): body is ApiErrorBody {
  if (typeof body !== 'object' || body === null || !('error' in body)) return false;
  const error: unknown = body.error;
  return typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string';
}

function messageKeyFor(code: string): string {
  return (KNOWN_ERROR_CODES as readonly string[]).includes(code) ? `errors.${code}` : 'errors.generic';
}

/** What a proxy in front of the API answers when the API itself cannot be reached. */
const GATEWAY_STATUSES = [502, 503, 504];

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof TimeoutError || (error instanceof HttpErrorResponse && error.status === 0)) {
    return new ApiError('connection', 0, 'connection', {}, 'errors.connection');
  }
  // A gateway error without the API's envelope means the request never reached the API: as good as offline.
  if (
    error instanceof HttpErrorResponse &&
    GATEWAY_STATUSES.includes(error.status) &&
    !isApiErrorBody(error.error)
  ) {
    return new ApiError('connection', error.status, 'connection', {}, 'errors.connection');
  }
  if (error instanceof HttpErrorResponse && isApiErrorBody(error.error)) {
    const { code, fields } = error.error.error;
    return new ApiError('http', error.status, code, fields ?? {}, messageKeyFor(code));
  }
  const status = error instanceof HttpErrorResponse ? error.status : 0;
  return new ApiError('http', status, 'server.unexpected', {}, messageKeyFor('server.unexpected'));
}
