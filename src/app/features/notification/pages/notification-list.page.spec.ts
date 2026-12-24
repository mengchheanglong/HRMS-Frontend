import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NotificationCountStore } from '../../../core/services/notification-count.store';
import { NotificationResponse } from '../models/notification.model';
import { NotificationListPage } from './notification-list.page';

const item = (linkPath: string | null): NotificationResponse => ({
  id: 'n-1',
  type: 'LEAVE_DECIDED',
  title: 'Your leave request was decided',
  body: 'Open My leave to see the result.',
  linkPath,
  read: false,
  createdAt: '2027-01-15T01:30:00Z',
});

describe('NotificationListPage', () => {
  let harness: RouterTestingHarness;
  let server: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'notifications', component: NotificationListPage },
          { path: 'me/leave', children: [] },
        ]),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
    server = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/notifications');
  });

  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
  };
  const flushCount = (count: number) =>
    server.expectOne('/api/v1/me/notifications/unread-count').flush({ data: { count } });
  const flushList = async (data: NotificationResponse[]) => {
    server
      .expectOne('/api/v1/me/notifications?page=0&size=20')
      .flush({ data, meta: { page: 0, size: 20, totalElements: data.length, totalPages: 1 } });
    await settle();
  };
  const element = () => harness.routeNativeElement as HTMLElement;
  const open = () => element().querySelector<HTMLButtonElement>('li button')?.click();

  it('NOT-03 reading one lowers the count by one and opens its page', async () => {
    const count = TestBed.inject(NotificationCountStore);
    flushCount(3);
    await flushList([item('/me/leave')]);
    expect(count.count()).toBe(3);

    open();
    server.expectOne('/api/v1/me/notifications/n-1/read').flush(null);
    flushCount(2);
    await settle();

    expect(count.count()).toBe(2);
    expect(TestBed.inject(Router).url).toBe('/me/leave');
  });

  it.each(['https://evil.example', '//evil.example', '/\\evil.example'])(
    'NOT-01 does not open the outside address %s',
    async (linkPath) => {
      const router = TestBed.inject(Router);
      const navigate = vi.spyOn(router, 'navigateByUrl');
      flushCount(1);
      await flushList([item(linkPath)]);

      open();
      server.expectOne('/api/v1/me/notifications/n-1/read').flush(null);
      flushCount(0);
      await settle();
      await flushList([{ ...item(linkPath), read: true }]);

      expect(navigate).not.toHaveBeenCalled();
      expect(router.url).toBe('/notifications');
    },
  );

  it('NOT-03 filters by subject and unread', async () => {
    flushCount(0);
    await flushList([]);
    await harness.navigateByUrl('/me/leave');
    await harness.navigateByUrl('/notifications?about=Attendance%20corrections&unread=true');
    flushCount(0);
    server
      .expectOne(
        '/api/v1/me/notifications?page=0&size=20&unread=true&type=CORRECTION_SUBMITTED&type=CORRECTION_DECIDED',
      )
      .flush({ data: [], meta: { page: 0, size: 20, totalElements: 0, totalPages: 0 } });
    await settle();

    expect(element().textContent).toContain('Nothing matches these filters');
  });

  it('NOT-03 shows the empty state and marks all as read', async () => {
    flushCount(0);
    await flushList([]);
    expect(element().textContent).toContain('No notifications');

    const button = [...element().querySelectorAll('button')].find((candidate) =>
      candidate.textContent?.includes('Mark all as read'),
    );
    button?.click();
    server.expectOne('/api/v1/me/notifications/read-all').flush(null);
    flushCount(0);
    await settle();
    await flushList([]);
  });
});
