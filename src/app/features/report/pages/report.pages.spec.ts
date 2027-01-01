import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Permission } from '../../../core/config/permissions';
import { SessionStore } from '../../../core/services/session.store';
import { AttendanceReportPage } from './attendance-report.page';
import { HeadcountReportPage } from './headcount-report.page';
import { LeaveReportPage } from './leave-report.page';
import { ReportHomePage } from './report-home.page';

describe('report pages', () => {
  let http: HttpTestingController;

  function setPermissions(permissions: Permission[]): void {
    TestBed.inject(SessionStore).setUser({
      id: 'u1',
      username: 'tester',
      displayName: 'Test User',
      employee: null,
      roles: [],
      permissions,
      employmentActive: true,
      mustChangePassword: false,
    });
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'reports', component: ReportHomePage },
          { path: 'reports/headcount', component: HeadcountReportPage },
          { path: 'reports/attendance', component: AttendanceReportPage },
          { path: 'reports/leave', component: LeaveReportPage },
        ]),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('FR-HRMS-24-01 ReportHomePage renders traceable counts and hides attention list for leadership', async () => {
    setPermissions(['report:aggregate']);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/reports', ReportHomePage);
    harness.detectChanges();

    http.expectOne('/api/v1/reports/dashboard').flush({
      data: { counts: [{ kind: 'ACTIVE_EMPLOYEES', count: 5, linkPath: '/reports/headcount' }] },
    });
    harness.detectChanges();

    const text = (harness.routeNativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Active employees');
    expect(text).toContain('5');
    expect(text).not.toContain('Matters needing attention');
  });

  it('FR-HRMS-24-01 FR-HRMS-24-05 HeadcountReportPage shows small-group suppression for leadership without HR filters', async () => {
    setPermissions(['report:aggregate']);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/reports/headcount', HeadcountReportPage);
    harness.detectChanges();

    http.expectOne('/api/v1/reports/headcount').flush({
      data: {
        filters: {},
        generatedAt: '2026-12-23T03:00:00Z',
        label: 'Synthetic demonstration data',
        rows: [],
        totals: {
          active: null,
          activeLabel: 'fewer than 3',
          inactive: null,
          separated: null,
          total: null,
          suppressed: true,
        },
      },
    });
    harness.detectChanges();

    const el = harness.routeNativeElement as HTMLElement;
    expect(el.textContent).toContain('Hidden: small group');
    expect(el.querySelector('hrms-filter-bar')).toBeNull();
    expect(el.querySelector('hrms-csv-export-button')).not.toBeNull();
  });

  it('FR-HRMS-24-02 AttendanceReportPage hides person filter for leadership viewer', async () => {
    setPermissions(['report:aggregate']);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(
      '/reports/attendance?from=2026-12-07&to=2026-12-18',
      AttendanceReportPage,
    );
    harness.detectChanges();

    http.expectOne('/api/v1/reports/attendance?from=2026-12-07&to=2026-12-18').flush({
      data: {
        filters: { from: '2026-12-07', to: '2026-12-18' },
        generatedAt: '2026-12-23T03:00:00Z',
        label: 'Synthetic demonstration data',
        rows: [],
        totals: {
          scheduledDays: 0,
          complete: 0,
          missingCheckOut: 0,
          noRecord: 0,
          onLeave: 0,
          unscheduled: 0,
          lateDays: 0,
          correctedDays: 0,
          workMinutes: 0,
          suppressed: false,
          suppressedLabel: null,
        },
      },
    });
    harness.detectChanges();

    const text = (harness.routeNativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('Employee ID');
  });

  it('FR-HRMS-24-03 LeaveReportPage formats used days with hrmsDays pipe', async () => {
    setPermissions(['report:aggregate']);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/reports/leave?year=2026', LeaveReportPage);
    harness.detectChanges();

    http.expectOne('/api/v1/reports/leave?year=2026').flush({
      data: {
        filters: { year: 2026 },
        generatedAt: '2026-12-23T03:00:00Z',
        label: 'Synthetic demonstration data',
        rows: [
          {
            employee: null,
            department: { id: 'd1', name: 'Engineering' },
            groupLabel: 'Engineering',
            leaveType: null,
            used: '2.50',
            cancelledRequests: 1,
          },
        ],
        totals: { used: '2.50', cancelledRequests: 1, suppressed: false, suppressedLabel: null },
      },
    });
    harness.detectChanges();

    const text = (harness.routeNativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Engineering');
    expect(text).toContain('2.5 days');
    expect(text).not.toContain('Leave type');
  });
});
