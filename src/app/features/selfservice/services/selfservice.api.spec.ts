import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SelfserviceApi } from './selfservice.api';

describe('SelfserviceApi', () => {
  let api: SelfserviceApi;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(SelfserviceApi);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  it('SELF-05 repeats the status parameter for several statuses', () => {
    api.documentRequests({ page: 0, size: 20, status: ['PENDING', 'APPROVED'] }).subscribe();

    server.expectOne('/api/v1/document-requests?page=0&size=20&status=PENDING&status=APPROVED');
  });

  it('SELF-05 uploads the finished document as form data', () => {
    const file = new File(['x'], 'letter.pdf', { type: 'application/pdf' });
    api.fulfill('r-1', file).subscribe();

    const { request } = server.expectOne('/api/v1/document-requests/r-1/fulfill');
    expect((request.body as FormData).get('file')).toBeInstanceOf(File);
    expect(request.headers.has('Content-Type')).toBe(false);
  });
});
