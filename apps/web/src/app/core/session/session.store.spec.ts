import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { aMember } from '../../../testing/members';
import { failConnection, flushApiError } from '../../../testing/http';
import { apiInterceptor } from '../http/api.interceptor';
import { SessionStore } from './session.store';

describe('SessionStore', () => {
  let store: SessionStore;
  let controller: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    store = TestBed.inject(SessionStore);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    controller.verify();
  });

  /** Lets the awaited request settle. */
  const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

  it('loads the member once', async () => {
    const first = store.ensureLoaded();
    const second = store.ensureLoaded();
    controller.expectOne('/api/me').flush({ data: aMember({ emailVerified: false }) });
    await Promise.all([first, second]);

    expect(store.isSignedIn()).toBe(true);
    expect(store.isEmailVerified()).toBe(false);
    expect(store.me()?.fullName).toBe('Test Founder');

    await store.ensureLoaded();
    controller.expectNone('/api/me');
  });

  it('is signed out after a 401', async () => {
    const loaded = store.ensureLoaded();
    flushApiError(controller.expectOne('/api/me'), 401, 'auth.unauthenticated');
    await loaded;

    expect(store.isSignedIn()).toBe(false);
    await store.ensureLoaded();
    controller.expectNone('/api/me');
  });

  it('asks again after a connection failure', async () => {
    const loaded = store.ensureLoaded();
    failConnection(controller.expectOne('/api/me'));
    await loaded;
    expect(store.isSignedIn()).toBe(false);

    const retried = store.ensureLoaded();
    controller.expectOne('/api/me').flush({ data: aMember() });
    await retried;

    expect(store.isSignedIn()).toBe(true);
  });

  it('refresh asks the API again', async () => {
    store.set(aMember({ emailVerified: false }));

    const refreshed = store.refresh();
    controller.expectOne('/api/me').flush({ data: aMember() });
    await refreshed;

    expect(store.isEmailVerified()).toBe(true);
  });

  it('signs out', async () => {
    store.set(aMember());

    const done = store.signOut();
    await tick();
    controller
      .expectOne({ method: 'POST', url: '/api/auth/sign-out' })
      .flush(null, { status: 204, statusText: '' });
    await done;

    expect(store.isSignedIn()).toBe(false);
  });

  it('treats a 401 on sign-out as signed out', async () => {
    store.set(aMember());

    const done = store.signOut();
    await tick();
    flushApiError(controller.expectOne('/api/auth/sign-out'), 401, 'auth.unauthenticated');
    await done;

    expect(store.isSignedIn()).toBe(false);
  });

  it('keeps the session when sign-out fails for another reason', async () => {
    store.set(aMember());

    const done = store.signOut().catch((error: unknown) => error);
    await tick();
    failConnection(controller.expectOne('/api/auth/sign-out'));
    await done;

    expect(store.isSignedIn()).toBe(true);
  });
});
