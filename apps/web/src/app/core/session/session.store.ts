import { Injectable, computed, inject, signal } from '@angular/core';
import type { MeView } from '@vb/shared-types';
import { firstValueFrom } from 'rxjs';
import { ApiError } from '../http/api-error';
import { SessionApi } from './session.api';

/** Who is signed in. The cookie is httpOnly, so `GET /api/me` is the only way to know. */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly api = inject(SessionApi);
  private readonly current = signal<MeView | null>(null);
  private loading: Promise<void> | null = null;

  readonly me = this.current.asReadonly();
  readonly isSignedIn = computed(() => this.current() !== null);
  readonly isEmailVerified = computed(() => this.current()?.emailVerified === true);

  /** Asks the API once. A connection failure counts as signed out for now, and the next call asks again. */
  ensureLoaded(): Promise<void> {
    this.loading ??= this.load();
    return this.loading;
  }

  async refresh(): Promise<void> {
    this.loading = this.load();
    await this.loading;
  }

  set(me: MeView): void {
    this.current.set(me);
    this.loading = Promise.resolve();
  }

  clear(): void {
    this.current.set(null);
    this.loading = Promise.resolve();
  }

  /** A 401 means the session had already ended, which is what was wanted. Other errors are thrown. */
  async signOut(): Promise<void> {
    try {
      await firstValueFrom(this.api.signOut());
    } catch (error: unknown) {
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
    this.clear();
  }

  private async load(): Promise<void> {
    try {
      this.current.set(await firstValueFrom(this.api.getMe()));
    } catch (error: unknown) {
      this.current.set(null);
      if (error instanceof ApiError && error.kind === 'connection') {
        this.loading = null;
      }
    }
  }
}
