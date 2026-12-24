import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NotificationApi } from './notification.api';

describe('NotificationApi', () => {
  let api: NotificationApi;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(NotificationApi);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  it('NOT-03 asks for unread notifications only, and leaves the filter out otherwise', () => {
    api.list({ page: 0, size: 20, unread: true }).subscribe();
    api.list({ page: 1, size: 20, unread: null }).subscribe();

    server.expectOne('/api/v1/me/notifications?page=0&size=20&unread=true');
    server.expectOne('/api/v1/me/notifications?page=1&size=20');
  });

  it('NOT-04 sends the version with an update and publishes without a body', () => {
    api
      .update('a-1', {
        title: 'Title',
        body: 'Text',
        audience: 'ALL',
        departmentIds: [],
        employeeIds: [],
        expiresOn: null,
        version: 3,
      })
      .subscribe();
    api.publish('a-1').subscribe();

    const update = server.expectOne('/api/v1/announcements/a-1');
    expect(update.request.method).toBe('PUT');
    expect(update.request.body.version).toBe(3);
    expect(server.expectOne('/api/v1/announcements/a-1/publish').request.body).toBeNull();
  });
});
