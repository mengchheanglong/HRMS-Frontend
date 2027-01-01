import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { errorInterceptor } from '../../../core/interceptors/error.interceptor';
import { SessionStore } from '../../../core/services/session.store';
import { EmployeePickerComponent } from '../../../shared/components/employee-picker.component';
import { HrRequestResponse } from '../models/selfservice.model';
import { HrRequestDetailPage } from './hr-request-detail.page';
import { HrRequestQueuePage } from './hr-request-queue.page';
import { MyHrRequestsPage } from './my-hr-requests.page';

const submitted: HrRequestResponse = {
  id: 'r-1',
  employee: {
    id: 'e-1',
    staffNo: 'DEMO-E-0001',
    fullName: 'Demo Employee',
    departmentName: null,
    positionTitle: null,
  },
  category: 'CONFIRMATION_LETTER',
  subject: 'Letter for a visit',
  details: 'Please confirm that I work here.',
  state: 'SUBMITTED',
  assignedTo: null,
  responseText: null,
  file: null,
  decisionReason: null,
  createdAt: '2027-01-14T02:00:00Z',
  reviewStartedAt: null,
  closedAt: null,
};
const mine: HrRequestResponse = {
  ...submitted,
  state: 'IN_REVIEW',
  assignedTo: { id: 'u-hr', name: 'Demo HR' },
  reviewStartedAt: '2027-01-15T02:00:00Z',
};
const completed: HrRequestResponse = {
  ...submitted,
  id: 'r-2',
  state: 'COMPLETED',
  responseText: 'It is attached.',
  reviewStartedAt: '2027-01-15T01:00:00Z',
  closedAt: '2027-01-15T02:00:00Z',
  file: {
    id: 'f-1',
    fileName: 'letter.pdf',
    contentType: 'application/pdf',
    sizeBytes: 1,
    uploadedAt: '2027-01-15T02:00:00Z',
  },
};
const page = (data: HrRequestResponse[]) => ({
  data,
  meta: { page: 0, size: 20, totalElements: data.length, totalPages: 1 },
});

describe('HR request pages', () => {
  let harness: RouterTestingHarness;
  let server: HttpTestingController;

  const open = async (url: string, employeeId = 'e-hr') => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        provideRouter(
          [
            { path: 'me/requests', component: MyHrRequestsPage },
            { path: 'hr-requests', component: HrRequestQueuePage },
            { path: 'hr-requests/:id', component: HrRequestDetailPage },
          ],
          withComponentInputBinding(),
        ),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
    TestBed.inject(SessionStore).setUser({
      id: 'u-hr',
      permissions: [],
      employee: { id: employeeId },
    } as unknown as Parameters<SessionStore['setUser']>[0]);
    server = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create(url);
  };
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
  };
  const element = () => harness.routeNativeElement as HTMLElement;
  const button = (name: string, root: ParentNode = element()) =>
    [...root.querySelectorAll('button')].find((item) => item.textContent?.trim() === name);

  const dialog = () => document.querySelector('mat-dialog-container') as Element;

  it('FR-HRMS-14-04 shows the outcome, and lets the employee withdraw an open request', async () => {
    await open('/me/requests');
    const list = '/api/v1/me/hr-requests?page=0&size=20';
    server.expectOne(list).flush(page([{ ...mine, assignedTo: null }, completed]));
    await settle();

    const [first, second] = element().querySelectorAll('article');
    expect(button('Download', first)).toBeUndefined();
    expect(first.textContent).toContain('In review');
    expect(button('Withdraw request', second)).toBeUndefined();
    expect(second.textContent).toContain('It is attached.');
    expect(second.textContent).toContain('Synthetic demonstration, not an official letter');

    // The test browser has neither of these.
    URL.createObjectURL = () => 'blob:x';
    URL.revokeObjectURL = () => undefined;
    const save = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue();
    button('Download', second)?.click();
    server.expectOne('/api/v1/me/hr-requests/r-2/file').flush(new Blob(['x']));
    expect(save).toHaveBeenCalledOnce();
    save.mockRestore();
    await settle();

    button('Withdraw request', element().querySelector('article') as Element)?.click();
    await settle();
    button('Withdraw request', dialog())?.click();
    await settle();
    server.expectOne('/api/v1/me/hr-requests/r-1/withdraw').flush({ data: submitted });
    await settle();
    server.expectOne(list).flush(page([]));
  });

  it('FR-HRMS-14-02 starts the HR queue with what needs action, and loads it once', async () => {
    await open('/hr-requests');
    server
      .expectOne(
        '/api/v1/hr-requests?page=0&size=20&sort=createdAt,desc&state=SUBMITTED&state=IN_REVIEW',
      )
      .flush(page([submitted]));
    await settle();

    expect(element().textContent).toContain('Demo Employee');

    const link = element().querySelector('table a') as HTMLAnchorElement;
    expect(link).toBeTruthy();
    link.click();
    await settle();
    expect(TestBed.inject(Router).url).toBe('/hr-requests/r-1');
    server.expectOne('/api/v1/hr-requests/r-1').flush({ data: submitted });
  });

  it('FR-HRMS-14-02 filters the HR queue by employee, and Clear filters empties the field', async () => {
    const first =
      '/api/v1/hr-requests?page=0&size=20&sort=createdAt,desc&state=SUBMITTED&state=IN_REVIEW';
    await open('/hr-requests');
    server.expectOne(first).flush(page([submitted]));
    await settle();

    const picker = harness.routeDebugElement?.query(By.directive(EmployeePickerComponent))
      .componentInstance as { onSelect(employee: unknown): void };
    picker.onSelect(submitted.employee);
    await new Promise((resolve) => setTimeout(resolve, 350));
    await settle();
    server.expectOne(`${first}&employeeId=e-1`).flush(page([submitted]));
    await settle();
    const field = element().querySelector<HTMLInputElement>('hrms-employee-picker input');
    expect(field?.value).toContain('Demo Employee');
    expect(TestBed.inject(Router).url).not.toContain('e-1');

    button('Clear filters')?.click();
    await new Promise((resolve) => setTimeout(resolve, 350));
    await settle();
    server.expectOne(first).flush(page([]));
    expect(field?.value).toBe('');
  });

  it('FR-HRMS-14-02 offers no action on your own request', async () => {
    await open('/hr-requests/r-1', 'e-1');
    server.expectOne('/api/v1/hr-requests/r-1').flush({ data: submitted });
    await settle();

    expect(element().textContent).toContain('This is your own request.');
    expect(button('Start review')).toBeUndefined();
  });

  it('FR-HRMS-14-02 only the assigned officer completes; taking over needs a reason', async () => {
    await open('/hr-requests/r-1');
    server
      .expectOne('/api/v1/hr-requests/r-1')
      .flush({ data: { ...mine, assignedTo: { id: 'u-other', name: 'Other HR' } } });
    await settle();
    expect(button('Complete request')).toBeUndefined();

    button('Take over')?.click();
    await settle();
    const reason = dialog().querySelector('textarea') as HTMLTextAreaElement;
    reason.value = 'On leave.';
    reason.dispatchEvent(new Event('input'));
    dialog().querySelector('form')?.requestSubmit();
    await settle();
    await settle();
    const take = server.expectOne('/api/v1/hr-requests/r-1/take');
    expect(take.request.body).toEqual({ reason: 'On leave.' });
    take.flush({ data: mine });
    await settle();

    expect(button('Complete request')).toBeTruthy();
  });

  it('FR-HRMS-14-02 explains that somebody else was faster, and loads it again', async () => {
    await open('/hr-requests/r-1');
    server.expectOne('/api/v1/hr-requests/r-1').flush({ data: submitted });
    await settle();

    button('Start review')?.click();
    server
      .expectOne('/api/v1/hr-requests/r-1/take')
      .flush(
        { error: { code: 'INVALID_STATE', message: 'x' } },
        { status: 409, statusText: 'Conflict' },
      );
    await settle();
    server
      .expectOne('/api/v1/hr-requests/r-1')
      .flush({ data: { ...mine, assignedTo: { id: 'u-other', name: 'Other HR' } } });
    await settle();

    expect(element().textContent).toContain('This was already updated.');
    expect(element().textContent).toContain('In review by Other HR');
  });

  it('FR-HRMS-14-03 needs a response or a document to complete a request', async () => {
    await open('/hr-requests/r-1');
    server.expectOne('/api/v1/hr-requests/r-1').flush({ data: mine });
    await settle();

    button('Complete request')?.click();
    await settle();

    expect(element().textContent).toContain('Enter a response or add a document first.');
    server.expectNone('/api/v1/hr-requests/r-1/complete');
  });
});
