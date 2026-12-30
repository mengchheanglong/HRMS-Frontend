import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UserResponse } from '../models/user-admin.model';
import { UserAdminApi } from './user-admin.api';

const USER: UserResponse = {
  id: 'test-user',
  externalId: 'usr_test',
  username: 'example',
  email: 'example@test.example',
  employee: null,
  roles: ['EMPLOYEE', 'HR_OFFICER'],
  status: 'ACTIVE',
  lockedUntil: null,
  lastLoginAt: null,
  version: 3,
};

describe('UserAdminApi', () => {
  let server: HttpTestingController;
  let api: UserAdminApi;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    server = TestBed.inject(HttpTestingController);
    api = TestBed.inject(UserAdminApi);
  });

  afterEach(() => server.verify());

  it('AUTH-02 sends the current page, sort and filters to the server', () => {
    api
      .list({ page: 1, size: 20, sort: 'lastLoginAt,desc', q: 'ex', role: 'HR_OFFICER' })
      .subscribe();
    const request = server.expectOne((req) => req.url === '/api/v1/users' && req.method === 'GET');
    expect(request.request.params.get('q')).toBe('ex');
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('sort')).toBe('lastLoginAt,desc');
    expect(request.request.params.get('role')).toBe('HR_OFFICER');
    request.flush({ data: [], meta: { page: 1, size: 20, totalElements: 0, totalPages: 0 } });
  });

  it('AUTH-02 submits the version when updating account details', () => {
    const { username, email, version } = USER;
    const payload = { username, email, employeeId: null, version };
    api.update(USER.id, payload).subscribe((updated) => expect(updated).toEqual(USER));

    const request = server.expectOne({ method: 'PUT', url: '/api/v1/users/test-user' });
    expect(request.request.body).toEqual(payload);
    request.flush({ data: USER });
  });

  it('AUTH-03 replaces roles using every selected role code', () => {
    api
      .replaceRoles(USER.id, { roles: USER.roles })
      .subscribe((updated) => expect(updated).toEqual(USER));

    const request = server.expectOne({ method: 'PUT', url: '/api/v1/users/test-user/roles' });
    expect(request.request.body).toEqual({ roles: ['EMPLOYEE', 'HR_OFFICER'] });
    request.flush({ data: USER });
  });
});
