import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, map, Observable, of, shareReplay, switchMap, tap } from 'rxjs';
import { ApiResponse } from '../../shared/models/api.model';
import { CurrentUserResponse, TokenResponse } from '../../shared/models/session.model';
import { API_URL } from '../config/api';
import { NotificationCountStore } from './notification-count.store';
import { SessionStore } from './session.store';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly session = inject(SessionStore);
  private readonly notifications = inject(NotificationCountStore);
  private refreshing: Observable<string> | null = null;

  signIn(username: string, password: string): Observable<CurrentUserResponse> {
    return this.http
      .post<ApiResponse<TokenResponse>>(`${API_URL}/auth/login`, { username, password })
      .pipe(
        tap(({ data }) => this.session.setToken(data.accessToken)),
        switchMap(() => this.loadUser()),
      );
  }

  /** Requests that fail together share one refresh. The cookie carries the refresh token. */
  refresh(): Observable<string> {
    this.refreshing ??= this.http
      .post<ApiResponse<TokenResponse>>(`${API_URL}/auth/refresh`, null)
      .pipe(
        map(({ data }) => data.accessToken),
        tap((token) => this.session.setToken(token)),
        finalize(() => (this.refreshing = null)),
        shareReplay(1),
      );
    return this.refreshing;
  }

  /** Runs once when the app starts. Visitors without a session continue signed out. */
  restore(): Observable<unknown> {
    return this.refresh().pipe(
      switchMap(() => this.loadUser()),
      catchError(() => {
        this.session.clear();
        return of(null);
      }),
    );
  }

  loadUser(): Observable<CurrentUserResponse> {
    return this.http.get<ApiResponse<CurrentUserResponse>>(`${API_URL}/auth/me`).pipe(
      map(({ data }) => data),
      tap((user) => this.session.setUser(user)),
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<CurrentUserResponse> {
    return this.http
      .post<void>(`${API_URL}/auth/change-password`, { currentPassword, newPassword })
      .pipe(switchMap(() => this.loadUser()));
  }

  /** Always ends the local session, even when the server cannot be reached. */
  signOut(): void {
    this.http
      .post<void>(`${API_URL}/auth/logout`, null)
      .pipe(
        catchError(() => of(null)),
        finalize(() => this.endSession()),
      )
      .subscribe();
  }

  /** Clears everything that belongs to the user and opens the sign-in page. */
  endSession(returnUrl?: string): void {
    this.session.clear();
    this.notifications.clear();
    void this.router.navigate(['/login'], { queryParams: returnUrl ? { returnUrl } : {} });
  }
}
