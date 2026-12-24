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
});
