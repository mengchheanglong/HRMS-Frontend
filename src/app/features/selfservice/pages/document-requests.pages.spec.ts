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
import { DocumentRequestResponse } from '../models/selfservice.model';
import { DocumentRequestDetailPage } from './document-request-detail.page';
import { DocumentRequestQueuePage } from './document-request-queue.page';
import { MyDocumentRequestsPage } from './my-document-requests.page';

const pending: DocumentRequestResponse = {
  id: 'r-1',
  employee: {
    id: 'e-1',
    staffNo: 'KIT-0001',
    fullName: 'Demo Employee',
    departmentName: null,
    positionTitle: null,
  },
  type: 'EMPLOYMENT_CERTIFICATE',
  otherTypeText: null,
  reason: 'For a bank.',
  status: 'PENDING',
  decision: null,
  fulfilledAt: null,
  file: null,
  createdAt: '2027-01-14T02:00:00Z',
};
const fulfilled: DocumentRequestResponse = {
  ...pending,
  id: 'r-2',
  status: 'FULFILLED',
  fulfilledAt: '2027-01-15T02:00:00Z',
  file: {
    id: 'f-1',
    fileName: 'letter.pdf',
    contentType: 'application/pdf',
    sizeBytes: 1,
    uploadedAt: '2027-01-15T02:00:00Z',
  },
};
const page = (data: DocumentRequestResponse[]) => ({
  data,
  meta: { page: 0, size: 20, totalElements: data.length, totalPages: 1 },
});

describe('document request pages', () => {
  let harness: RouterTestingHarness;
  let server: HttpTestingController;

  const open = async (url: string, employeeId = 'e-hr') => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        provideRouter(
          [
            { path: 'me/documents', component: MyDocumentRequestsPage },
            { path: 'document-requests', component: DocumentRequestQueuePage },
            { path: 'document-requests/:id', component: DocumentRequestDetailPage },
          ],
          withComponentInputBinding(),
        ),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
    TestBed.inject(SessionStore).setUser({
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

  it('SELF-05 offers the download only for a fulfilled request', async () => {
    await open('/me/documents');
    server
      .expectOne('/api/v1/me/document-requests?page=0&size=20')
      .flush(page([pending, fulfilled]));
    await settle();

    const [first, second] = element().querySelectorAll('article');
    expect(button('Download', first)).toBeUndefined();
    expect(button('Cancel request', first)).toBeTruthy();
    expect(button('Cancel request', second)).toBeUndefined();
    expect(second.textContent).toContain('Ready to download');

    // The test browser has neither of these.
    URL.createObjectURL = () => 'blob:x';
    URL.revokeObjectURL = () => undefined;
    const save = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue();
    button('Download', second)?.click();
    server.expectOne('/api/v1/me/document-requests/r-2/file').flush(new Blob(['x']));
    expect(save).toHaveBeenCalledOnce();
    save.mockRestore();
  });

  it('SELF-05 starts the HR queue with what needs action, and loads it once', async () => {
    await open('/document-requests');
    server
      .expectOne(
        '/api/v1/document-requests?page=0&size=20&sort=createdAt,desc&status=PENDING&status=APPROVED',
      )
      .flush(page([pending]));
    await settle();

    expect(element().textContent).toContain('Demo Employee');
  });

  it('SELF-05 filters the HR queue by employee, and Clear filters empties the field', async () => {
    const first =
      '/api/v1/document-requests?page=0&size=20&sort=createdAt,desc&status=PENDING&status=APPROVED';
    await open('/document-requests');
    server.expectOne(first).flush(page([pending]));
    await settle();

    const picker = harness.routeDebugElement?.query(By.directive(EmployeePickerComponent))
      .componentInstance as { onSelect(employee: unknown): void };
    picker.onSelect(pending.employee);
    await new Promise((resolve) => setTimeout(resolve, 350));
    await settle();
    server.expectOne(`${first}&employeeId=e-1`).flush(page([pending]));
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

  it('SELF-05 hides the decision on your own request', async () => {
    await open('/document-requests/r-1', 'e-1');
    server.expectOne('/api/v1/document-requests/r-1').flush({ data: pending });
    await settle();

    expect(element().textContent).toContain('This is your own request.');
    expect(button('Approve request')).toBeUndefined();
  });

  it('SELF-05 explains a request that was already decided, and loads it again', async () => {
    await open('/document-requests/r-1');
    server.expectOne('/api/v1/document-requests/r-1').flush({ data: pending });
    await settle();

    button('Approve request')?.click();
    await settle();
    const dialog = document.querySelector('mat-dialog-container') as Element;
    button('Approve request', dialog)?.click();
    await settle();
    server
      .expectOne('/api/v1/document-requests/r-1/approve')
      .flush(
        { error: { code: 'INVALID_STATE', message: 'x' } },
        { status: 409, statusText: 'Conflict' },
      );
    await settle();
    server
      .expectOne('/api/v1/document-requests/r-1')
      .flush({ data: { ...pending, status: 'CANCELLED' } });
    await settle();

    expect(element().textContent).toContain('This was already updated.');
    expect(button('Approve request')).toBeUndefined();
  });

  it('SELF-05 needs a file before finishing an approved request', async () => {
    await open('/document-requests/r-1');
    server
      .expectOne('/api/v1/document-requests/r-1')
      .flush({ data: { ...pending, status: 'APPROVED' } });
    await settle();

    button('Upload and finish')?.click();
    await settle();

    expect(element().textContent).toContain('Choose the finished document.');
    server.expectNone('/api/v1/document-requests/r-1/fulfill');
  });
});
