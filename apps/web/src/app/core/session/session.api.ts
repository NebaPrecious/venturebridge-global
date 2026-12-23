import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { ApiData, MeView } from '@vb/shared-types';
import { type Observable, map } from 'rxjs';
import { skipAuthRedirect } from '../http/skip-auth-redirect';

@Injectable({ providedIn: 'root' })
export class SessionApi {
  private readonly http = inject(HttpClient);

  /** 401 means signed out: an expected answer here. */
  getMe(): Observable<MeView> {
    return this.http.get<ApiData<MeView>>('/api/me', skipAuthRedirect()).pipe(map((res) => res.data));
  }

  signOut(): Observable<null> {
    return this.http.post<unknown>('/api/auth/sign-out', null, skipAuthRedirect()).pipe(map(() => null));
  }
}
