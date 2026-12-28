import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AccessLogPage } from './access-log.page';

describe('AccessLogPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'admin/integration/log', component: AccessLogPage }]),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('IR-HRMS-11 loads paged access logs with URL filters and renders rows', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/integration/log?correlationId=corr-123', AccessLogPage);
    harness.detectChanges();

    const req = http.expectOne(
      '/api/v1/integration/access-log?correlationId=corr-123&page=0&size=20&sort=occurredAt,desc',
    );
    req.flush({
      data: [
        {
          id: 'log-1',
          occurredAt: '2026-12-23T03:00:00Z',
          caller: 'svc-ams',
          operation: 'LIST_EMPLOYEE_STATUSES',
          correlationId: 'corr-123',
          httpStatus: 200,
          code: null,
          snapshotId: 'snap_1',
          recordCount: 2,
          durationMs: 14,
        },
      ],
      meta: { page: 0, size: 20, totalElements: 1, totalPages: 1 },
    });
    harness.detectChanges();

    const text = (harness.routeNativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('svc-ams');
    expect(text).toContain('LIST_EMPLOYEE_STATUSES');
    expect(text).toContain('corr-123');
    expect(text).toContain('200');
  });
});
