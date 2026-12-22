import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DateAdapter, MAT_DATE_FORMATS, MATERIAL_ANIMATIONS } from '@angular/material/core';
import { provideRouter } from '@angular/router';
import { errorInterceptor } from '../../../core/interceptors/error.interceptor';
import { HRMS_DATE_FORMATS, HrmsDateAdapter } from '../../../shared/utils/dates';
import { AnnouncementResponse } from '../models/notification.model';
import { AnnouncementDetailPage } from './announcement-detail.page';

const draft: AnnouncementResponse = {
  id: 'a-1',
  title: 'Holiday calendar',
  body: 'Please review it.',
  audience: 'ALL',
  departmentIds: [],
  employeeIds: [],
  expiresOn: null,
  status: 'DRAFT',
  publishedAt: null,
  recipientCount: 0,
  readCount: 0,
  version: 1,
};

describe('AnnouncementDetailPage', () => {
  let fixture: ComponentFixture<AnnouncementDetailPage>;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: DateAdapter, useClass: HrmsDateAdapter },
        { provide: MAT_DATE_FORMATS, useValue: HRMS_DATE_FORMATS },
      ],
    });
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AnnouncementDetailPage);
    fixture.componentRef.setInput('id', 'a-1');
    fixture.detectChanges();
  });

  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  };
  const load = async (record: AnnouncementResponse) => {
    server.expectOne('/api/v1/departments').flush({ data: [] });
    server.expectOne('/api/v1/announcements/a-1').flush({ data: record });
    await settle();
  };
  const text = () => (fixture.nativeElement as HTMLElement).textContent;
  const button = (name: string, root: ParentNode = document) =>
    [...root.querySelectorAll('button')].find((candidate) => candidate.textContent?.includes(name));
  const dialog = () => document.querySelector('mat-dialog-container');

  afterEach(() => fixture.destroy());

  it('NOT-04 shows the audience and publishes only after confirmation', async () => {
    await load(draft);

    button('Publish announcement')?.click();
    await settle();

    expect(dialog()?.textContent).toContain('Audience: Everyone');
    server.expectNone('/api/v1/announcements/a-1/publish');

    button('Publish announcement', dialog() as Element)?.click();
    await settle();
    server
      .expectOne('/api/v1/announcements/a-1/publish')
      .flush({ data: { ...draft, status: 'PUBLISHED', recipientCount: 42 } });
    await settle();

    expect(text()).toContain('0 of 42');
    expect(button('Withdraw announcement', fixture.nativeElement)).toBeTruthy();
    expect(button('Publish announcement', fixture.nativeElement)).toBeUndefined();
  });

  it('NOT-04 keeps what was typed when someone else changed the draft', async () => {
    await load(draft);
    const title = (fixture.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    title.value = 'My new title';
    title.dispatchEvent(new Event('input'));

    button('Save draft', fixture.nativeElement)?.click();
    server
      .expectOne('/api/v1/announcements/a-1')
      .flush(
        { error: { code: 'STALE_VERSION', message: 'stale' } },
        { status: 409, statusText: 'Conflict' },
      );
    await settle();

    expect(text()).toContain('Someone else changed this record.');
    expect(button('Reload', fixture.nativeElement)).toBeTruthy();
    expect(title.value).toBe('My new title');
  });

  it('NOT-04 offers no action on a withdrawn announcement', async () => {
    await load({ ...draft, status: 'WITHDRAWN' });

    expect(button('Publish', fixture.nativeElement)).toBeUndefined();
    expect(button('Withdraw announcement', fixture.nativeElement)).toBeUndefined();
  });
});
