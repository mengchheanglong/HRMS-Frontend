import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Permissions } from '../../../core/config/permissions';
import { SessionStore } from '../../../core/services/session.store';
import { AnnouncementListPage } from './announcement-list.page';

const empty = { data: [], meta: { page: 0, size: 20, totalElements: 0, totalPages: 0 } };

describe('AnnouncementListPage', () => {
  const open = async (url: string, permissions: string[]) => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(
          [{ path: 'announcements', component: AnnouncementListPage }],
          withComponentInputBinding(),
        ),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
    TestBed.inject(SessionStore).setUser({
      permissions,
    } as unknown as Parameters<SessionStore['setUser']>[0]);
    const harness = await RouterTestingHarness.create(url);
    return { harness, server: TestBed.inject(HttpTestingController) };
  };

  it('NOT-04 gives staff only their own announcements, even with the manage address', async () => {
    const { harness, server } = await open('/announcements?view=manage', []);

    server.expectOne('/api/v1/me/announcements?page=0&size=20').flush(empty);
    server.expectNone((request) => request.url === '/api/v1/announcements');
    expect(harness.routeNativeElement?.textContent).not.toContain('New announcement');
    expect(harness.routeNativeElement?.textContent).not.toContain('Manage');
  });

  it('NOT-04 lets a manager of announcements write and manage them', async () => {
    const { harness, server } = await open('/announcements?view=manage', [
      Permissions.ANNOUNCEMENT_MANAGE,
    ]);

    server.expectOne('/api/v1/announcements?page=0&size=20&sort=publishedAt,desc').flush(empty);
    expect(harness.routeNativeElement?.textContent).toContain('New announcement');
  });
});
