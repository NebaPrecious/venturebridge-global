import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { aMember } from '../../../testing/members';
import { flushApiError } from '../../../testing/http';
import { SessionStore } from '../session/session.store';
import { ApiError } from './api-error';
import { apiInterceptor } from './api.interceptor';
import { skipAuthRedirect } from './skip-auth-redirect';

describe('apiInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let navigateByUrl: jest.SpyInstance;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    navigateByUrl = jest.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => {
    controller.verify();
  });

  async function failWith(status: number, code: string, options = {}): Promise<unknown> {
    const result = firstValueFrom(http.get('/api/thing', options)).catch((error: unknown) => error);
    flushApiError(controller.expectOne('/api/thing'), status, code);
    return result;
  }

  it('sends cookies with API calls', () => {
    http.get('/api/thing').subscribe();

    const request = controller.expectOne('/api/thing');
    expect(request.request.withCredentials).toBe(true);
    request.flush({});
  });

  it('leaves other URLs alone', async () => {
    const result = firstValueFrom(http.get('/assets/thing.json')).catch((error: unknown) => error);

    const request = controller.expectOne('/assets/thing.json');
    expect(request.request.withCredentials).toBe(false);
    request.flush('nope', { status: 401, statusText: 'Unauthorized' });

    expect(await result).not.toBeInstanceOf(ApiError);
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('turns failures into ApiError', async () => {
    const error = await failWith(429, 'request.rateLimited');

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe('request.rateLimited');
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('clears the session and goes to sign-in on a 401', async () => {
    const session = TestBed.inject(SessionStore);
    session.set(aMember());

    await failWith(401, 'auth.unauthenticated');

    expect(session.isSignedIn()).toBe(false);
    expect(navigateByUrl).toHaveBeenCalledWith('/sign-in');
  });

  it('does not redirect a 401 when the request asks it not to', async () => {
    const session = TestBed.inject(SessionStore);
    session.set(aMember());

    await failWith(401, 'auth.invalidCredentials', skipAuthRedirect());

    expect(session.isSignedIn()).toBe(true);
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('goes to /verify-email on 403 auth.emailNotVerified', async () => {
    await failWith(403, 'auth.emailNotVerified');

    expect(navigateByUrl).toHaveBeenCalledWith('/verify-email');
  });

  it('does not redirect other 403s', async () => {
    await failWith(403, 'request.originNotAllowed');

    expect(navigateByUrl).not.toHaveBeenCalled();
  });
});
