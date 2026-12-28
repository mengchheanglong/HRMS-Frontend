import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { provideRouter } from '@angular/router';
import { IntegrationStatusPage } from './integration-status.page';

describe('IntegrationStatusPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('IR-HRMS-11 shows both AMS and LMS consumers, "No request yet" when unused, and no secret', () => {
    const fixture = TestBed.createComponent(IntegrationStatusPage);
    fixture.detectChanges();

    const req = http.expectOne('/api/v1/integration/status');
    req.flush({
      data: {
        consumers: [
          {
            consumer: 'AMS',
            lastSuccessfulReadAt: '2026-12-23T03:00:00Z',
            totalRequests: 5,
            successfulRequests: 4,
            failedRequests: 1,
          },
          {
            consumer: 'LMS',
            lastSuccessfulReadAt: null,
            totalRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
          },
        ],
      },
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Academic Management System (AMS)');
    expect(text).toContain('Learning Management System (LMS)');
    expect(text).toContain('No request yet');
    expect(text).not.toMatch(/Bearer|token|secret|sha256/i);
  });
});
