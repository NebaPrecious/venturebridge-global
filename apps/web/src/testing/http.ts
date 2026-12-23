import { HttpErrorResponse } from '@angular/common/http';
import type { TestRequest } from '@angular/common/http/testing';
import type { FieldErrorCode } from '@vb/shared-types';

/** The API's error envelope, as an HttpErrorResponse. */
export function apiErrorResponse(
  status: number,
  code: string,
  fields?: Partial<Record<string, FieldErrorCode[]>>,
): HttpErrorResponse {
  return new HttpErrorResponse({ status, error: { error: fields ? { code, fields } : { code } } });
}

/** Answers a pending request with the API's error envelope. */
export function flushApiError(
  request: TestRequest,
  status: number,
  code: string,
  fields?: Partial<Record<string, FieldErrorCode[]>>,
): void {
  request.flush({ error: fields ? { code, fields } : { code } }, { status, statusText: 'Error' });
}

/** Fails a pending request as if the network were down (status 0). */
export function failConnection(request: TestRequest): void {
  request.error(new ProgressEvent('error'));
}
