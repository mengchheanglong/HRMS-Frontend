import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Permissions } from '../../../core/config/permissions';
import { SessionStore } from '../../../core/services/session.store';
import { CurrentUserResponse } from '../../../shared/models/session.model';
import { profileRequest, userProfileForm } from '../components/user-form.component';
import { UserResponse } from '../models/user-admin.model';
import { UserDetailPage } from './user-detail.page';

const account = {
  id: 'account-id',
  username: 'administrator',
  email: 'admin@test.example',
  employee: null,
  roles: ['TECH_OPERATOR'],
};

describe('UserDetailPage', () => {
  let server: HttpTestingController;

  beforeEach(() => {
    const paramMap = convertToParamMap({ id: account.id });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: of(paramMap), snapshot: { paramMap } } },
      ],
    });
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  const response: UserResponse = {
    ...account,
    externalId: 'usr_test',
    status: 'ACTIVE',
    lockedUntil: null,
    lastLoginAt: null,
    version: 0,
  };

  async function render(userId: string, permissions: string[], record = response) {
    const sessionUser: CurrentUserResponse = {
      ...account,
      id: userId,
      permissions,
      displayName: account.username,
      employmentActive: true,
      mustChangePassword: false,
    };
    TestBed.inject(SessionStore).setUser(sessionUser);
    const fixture = TestBed.createComponent(UserDetailPage);
    fixture.detectChanges();
    await fixture.whenStable();
    server.expectOne('/api/v1/users/account-id').flush({ data: record });
    await fixture.whenStable();
    return fixture;
  }

  it('AUTH-03 and AUTH-05 hides deactivation and role changes on the signed-in account', async () => {
    const { nativeElement: view } = await render(account.id, [
      Permissions.USER_MANAGE,
      Permissions.ROLE_ASSIGN,
    ]);

    expect(view.textContent).toContain('Reset password');
    expect(view.textContent).not.toContain('Deactivate account');
    expect(view.textContent).not.toContain('Edit roles');
  });

  it('AUTH-04 hides role editing if the session lacks role:assign', async () => {
    const { nativeElement: view } = await render('another-admin', [Permissions.USER_MANAGE]);

    expect(view.textContent).toContain('Deactivate account');
    expect(view.textContent).not.toContain('Edit roles');
  });

  it.each([
    { username: account.username, version: 1, expectedVersion: 1 },
    { username: 'changed-elsewhere', version: 2, expectedVersion: 0 },
  ])(
    'XR-10 keeps a pending edit safe when activation returns $username',
    async ({ username, version, expectedVersion }) => {
      const fixture = await render('another-admin', [Permissions.USER_MANAGE], {
        ...response,
        status: 'DEACTIVATED',
      });
      const view: HTMLElement = fixture.nativeElement;
      const email = view.querySelector<HTMLInputElement>('input[formControlName="email"]');
      if (!email) throw new Error('Email input is missing');
      email.value = 'draft@test.example';
      email.dispatchEvent(new Event('input', { bubbles: true }));

      const activate = Array.from(view.querySelectorAll('button')).find(
        (button) => button.textContent.trim() === 'Activate account',
      );
      if (!activate) throw new Error('Activate button is missing');
      activate.click();
      server.expectOne({ url: '/api/v1/users/account-id/activate', method: 'POST' }).flush({
        data: { ...response, username, version },
      });
      await fixture.whenStable();

      expect(email.value).toBe('draft@test.example');
      view
        .querySelector('form')
        ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      const save = server.expectOne({ url: '/api/v1/users/account-id', method: 'PUT' });
      expect(save.request.body).toMatchObject({
        email: 'draft@test.example',
        username: account.username,
        version: expectedVersion,
      });
      save.flush({ data: { ...response, email: 'draft@test.example', version: version + 1 } });
    },
  );
});

it('XR-10 keeps an existing link unless the user selects a replacement or explicitly removes it', () => {
  const form = userProfileForm();

  expect(profileRequest(form, 'linked-id').employeeId).toBe('linked-id');
  form.controls.unlinkEmployee.setValue(true);
  expect(profileRequest(form, 'linked-id').employeeId).toBeNull();
  form.controls.employeeId.setValue('3e41399e-5ea6-4074-ae8b-c8fca11a2f97');
  expect(profileRequest(form, 'linked-id').employeeId).toBe('3e41399e-5ea6-4074-ae8b-c8fca11a2f97');
});
