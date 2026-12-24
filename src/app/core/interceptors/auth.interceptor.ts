import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { ApiError } from '../../shared/models/api.model';
import { API_URL } from '../config/api';
import { AuthService } from '../services/auth.service';
import { SessionStore } from '../services/session.store';

const WITHOUT_TOKEN = ['/auth/login', '/auth/refresh', '/auth/logout', '/public/'];

/** Adds the access token. On an expired token it refreshes once and repeats the request. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const isApi = request.url.startsWith(`${API_URL}/`);
  if (!isApi || WITHOUT_TOKEN.some((path) => request.url.startsWith(API_URL + path))) {
    return next(request);
  }
  const session = inject(SessionStore);
  const auth = inject(AuthService);
  const router = inject(Router);

  const endSession = (error: unknown) => {
    // A second request that failed at the same time finds the session already cleared.
    if (session.isSignedIn()) {
      auth.endSession(router.url);
    }
    return throwError(() => error);
  };

  return next(withToken(request, session.accessToken())).pipe(
    catchError((error: unknown) => {
      const code = error instanceof ApiError ? error.code : null;
      if (code === 'SESSION_REVOKED') {
        return endSession(error);
      }
      if (code === 'EMPLOYMENT_NOT_ACTIVE') {
        // Clears what the screens show at once; the guards keep every page closed.
        session.endEmployment();
        void router.navigateByUrl('/access-ended');
      }
      if (code !== 'UNAUTHENTICATED') {
        return throwError(() => error);
      }
      return auth.refresh().pipe(
        catchError((refreshError: unknown) =>
          refreshError instanceof ApiError && refreshError.code !== 'NETWORK_ERROR'
            ? endSession(refreshError)
            : throwError(() => refreshError),
        ),
        switchMap((token) => next(withToken(request, token))),
      );
    }),
  );
};

function withToken(request: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request;
}
