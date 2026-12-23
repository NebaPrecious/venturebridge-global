import { HttpErrorResponse } from '@angular/common/http';
import { NEVER, firstValueFrom, timeout } from 'rxjs';
import { apiErrorResponse } from '../../../testing/http';
import { ApiError, toApiError } from './api-error';

describe('toApiError', () => {
  it('treats an offline request (status 0) as a connection error', () => {
    const error = toApiError(new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error.kind).toBe('connection');
    expect(error.status).toBe(0);
    expect(error.code).toBe('connection');
    expect(error.messageKey).toBe('errors.connection');
  });

  it('treats a timeout as a connection error', async () => {
    const timedOut = await firstValueFrom(NEVER.pipe(timeout(1))).catch((caught: unknown) => caught);
    const error = toApiError(timedOut);

    expect(error.kind).toBe('connection');
    expect(error.messageKey).toBe('errors.connection');
  });

  it('reads the code and field errors from the API envelope', () => {
    const error = toApiError(
      apiErrorResponse(400, 'validation.failed', { email: ['invalid'], password: ['tooShort'] }),
    );

    expect(error.kind).toBe('http');
    expect(error.status).toBe(400);
    expect(error.code).toBe('validation.failed');
    expect(error.fields).toEqual({ email: ['invalid'], password: ['tooShort'] });
    expect(error.messageKey).toBe('errors.validation.failed');
  });

  it('gives empty fields when the envelope has none', () => {
    expect(toApiError(apiErrorResponse(401, 'auth.invalidCredentials')).fields).toEqual({});
  });

  it.each([502, 503, 504])(
    'treats a %s from a proxy (no envelope) as a connection error, since the API was not reached',
    (status) => {
      const error = toApiError(new HttpErrorResponse({ status, error: '<html>Bad gateway</html>' }));

      expect(error.kind).toBe('connection');
      expect(error.status).toBe(status);
      expect(error.messageKey).toBe('errors.connection');
    },
  );

  it('keeps the API envelope when the API itself answers 503', () => {
    const error = toApiError(apiErrorResponse(503, 'server.unexpected'));

    expect(error.kind).toBe('http');
    expect(error.code).toBe('server.unexpected');
  });

  it('treats any other response without the envelope as unexpected', () => {
    const error = toApiError(new HttpErrorResponse({ status: 500, error: 'Internal Server Error' }));

    expect(error.kind).toBe('http');
    expect(error.status).toBe(500);
    expect(error.code).toBe('server.unexpected');
    expect(error.messageKey).toBe('errors.server.unexpected');
  });

  it('uses the generic message for a code the app does not know', () => {
    const error = toApiError(apiErrorResponse(418, 'something.new'));

    expect(error.code).toBe('something.new');
    expect(error.messageKey).toBe('errors.generic');
  });

  it('treats a thrown non-HTTP value as unexpected', () => {
    const error = toApiError(new Error('boom'));

    expect(error.status).toBe(0);
    expect(error.code).toBe('server.unexpected');
  });

  it('returns an ApiError unchanged', () => {
    const original = toApiError(apiErrorResponse(409, 'auth.emailTaken'));

    expect(toApiError(original)).toBe(original);
  });
});
