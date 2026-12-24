import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Component } from '@angular/core';
import { ApiError } from '../../shared/models/api.model';
import { CurrentUserResponse } from '../../shared/models/session.model';
import {
  accessEndedGuard,
  authGuard,
  employeeGuard,
  permissionGuard,
} from '../guards/session.guards';
import { NotificationCountStore } from '../services/notification-count.store';
import { SessionStore } from '../services/session.store';
import { authInterceptor } from './auth.interceptor';
import { errorInterceptor } from './error.interceptor';

@Component({ template: 'page' })
class Page {}

const USER: CurrentUserResponse = {
  id: 'u1',
  username: 'demo',
  displayName: 'Demo',
  employee: null,
  roles: ['EMPLOYEE'],
  permissions: ['employee:lookup'],
  employmentActive: true,
  mustChangePassword: false,
};

const failure = (code: string) => ({
  error: { code, message: 'Message', fieldErrors: [], requestId: 'r1', timestamp: null },
});
const unauthorized = { status: 401, statusText: 'Unauthorized' };
const token = (accessToken: string) => ({
  data: { accessToken, tokenType: 'Bearer', expiresIn: 900, mustChangePassword: false },
});

describe('session handling', () => {
  let http: HttpClient;
  let server: HttpTestingController;
  let session: SessionStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'login', component: Page },
          { path: 'home', component: Page, canActivate: [authGuard] },
          { path: 'change-password', component: Page, canActivate: [authGuard] },
          { path: 'no-access', component: Page },
          { path: 'access-ended', component: Page, canActivate: [accessEndedGuard] },
          { path: 'payroll', component: Page, canActivate: [permissionGuard('payroll:manage')] },
          { path: 'me', component: Page, canActivate: [employeeGuard] },
        ]),
      ],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
    session = TestBed.inject(SessionStore);
    session.setToken('old');
    session.setUser(USER);
  });

  afterEach(() => server.verify());

  it('AUTH-01 refreshes once for two requests that fail together, then repeats both', () => {
    const results: unknown[] = [];
    http.get('/api/v1/a').subscribe((value) => results.push(value));
    http.get('/api/v1/b').subscribe((value) => results.push(value));
    server.expectOne('/api/v1/a').flush(failure('UNAUTHENTICATED'), unauthorized);
    server.expectOne('/api/v1/b').flush(failure('UNAUTHENTICATED'), unauthorized);

    const refresh = server.expectOne('/api/v1/auth/refresh');
    expect(refresh.request.headers.has('Authorization')).toBe(false);
    refresh.flush(token('new'));

    for (const path of ['/api/v1/a', '/api/v1/b']) {
      const repeated = server.expectOne(path);
      expect(repeated.request.headers.get('Authorization')).toBe('Bearer new');
      repeated.flush(path);
    }
    expect(results).toEqual(['/api/v1/a', '/api/v1/b']);
  });

  it('AUTH-05 ends the session on SESSION_REVOKED: clears the user and opens sign-in', async () => {
    const notifications = TestBed.inject(NotificationCountStore);
    notifications.refresh();
    server.expectOne('/api/v1/me/notifications/unread-count').flush({ data: { count: 3 } });
    expect(notifications.count()).toBe(3);
    const harness = await RouterTestingHarness.create('/home');
    let error: unknown;
    http.get('/api/v1/a').subscribe({ error: (thrown: unknown) => (error = thrown) });
    server.expectOne('/api/v1/a').flush(failure('SESSION_REVOKED'), unauthorized);
    expect(error).toBeInstanceOf(ApiError);
    expect(session.isSignedIn()).toBe(false);
    expect(session.accessToken()).toBeNull();
    expect(notifications.count()).toBe(0);
    await harness.fixture.whenStable();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Fhome'));
  });

  it('XR-HRMS-03 closes every page when the employment is no longer active', async () => {
    const harness = await RouterTestingHarness.create('/home');
    const router = TestBed.inject(Router);
    await harness.navigateByUrl('/access-ended');
    expect(router.url).toBe('/home');

    http.get('/api/v1/a').subscribe({ error: () => undefined });
    server
      .expectOne('/api/v1/a')
      .flush(failure('EMPLOYMENT_NOT_ACTIVE'), { status: 403, statusText: 'Forbidden' });
    await vi.waitFor(() => expect(router.url).toBe('/access-ended'));
    expect(session.isSignedIn()).toBe(true);
    expect(session.user()?.permissions).toEqual([]);

    await harness.navigateByUrl('/home');
    expect(router.url).toBe('/access-ended');
  });

  it('keeps the session when the refresh fails because the network is down', () => {
    let error: ApiError | undefined;
    http.get('/api/v1/a').subscribe({ error: (thrown: ApiError) => (error = thrown) });
    server.expectOne('/api/v1/a').flush(failure('UNAUTHENTICATED'), unauthorized);
    server.expectOne('/api/v1/auth/refresh').error(new ProgressEvent('error'));
    expect(error?.code).toBe('NETWORK_ERROR');
    expect(session.isSignedIn()).toBe(true);
  });

  it('never sends the token to another site', () => {
    http.get('https://example.com/api/v1/a').subscribe();
    const request = server.expectOne('https://example.com/api/v1/a');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush(null);
  });

  it('reads the error of a failed download', async () => {
    const error = new Promise<ApiError>((resolve) =>
      http.get('/api/v1/file', { responseType: 'blob' }).subscribe({ error: resolve }),
    );
    server
      .expectOne('/api/v1/file')
      .flush(new Blob([JSON.stringify(failure('NOT_FOUND'))]), { status: 404, statusText: 'x' });
    expect((await error).code).toBe('NOT_FOUND');
  });

  it('NFR-02 blocks a direct address without the permission or an employee profile', async () => {
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    await harness.navigateByUrl('/payroll');
    expect(router.url).toBe('/no-access');
    await harness.navigateByUrl('/me');
    expect(router.url).toBe('/no-access');
    session.setUser({ ...USER, permissions: ['payroll:manage'] });
    await harness.navigateByUrl('/payroll');
    expect(router.url).toBe('/payroll');
  });

  it('AUTH-02 allows only the password page until a temporary password is changed', async () => {
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    session.setUser({ ...USER, mustChangePassword: true });
    await harness.navigateByUrl('/home');
    expect(router.url).toBe('/change-password');
    session.clear();
    await harness.navigateByUrl('/home');
    expect(router.url).toBe('/login?returnUrl=%2Fhome');
  });
});
