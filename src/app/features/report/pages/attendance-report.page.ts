import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Permissions } from '../../../core/config/permissions';
import { SessionStore } from '../../../core/services/session.store';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table.component';
import { FilterBarComponent, FilterValues } from '../../../shared/components/filter-bar.component';
import { DepartmentSelectComponent } from '../../../shared/components/option-select.components';
import { ApiError } from '../../../shared/models/api.model';
import { ReportShellComponent } from '../components/report-shell.component';
import { AttendanceReportResponse, AttendanceRow } from '../models/report.model';
import { ReportApi } from '../services/report.api';

interface AttendanceTableRow extends AttendanceRow {
  id: string;
}

@Component({
  selector: 'hrms-attendance-report-page',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    DataTableComponent,
    DepartmentSelectComponent,
    FilterBarComponent,
    ReportShellComponent,
  ],
  template: `
    <hrms-report-shell
      heading="Attendance report"
      exportPath="/reports/attendance/export"
      [exportFilters]="exportFilters()"
      exportFileName="attendance-report.csv"
      [label]="report()?.label ?? null"
      [generatedAt]="report()?.generatedAt ?? null"
      [suppressed]="report()?.totals?.suppressed ?? false"
      [loading]="loading()"
      [error]="error()"
      [errorHeading]="errorHeading()"
      (retry)="load()"
    >
      <hrms-filter-bar
        reportFilters
        [form]="filterForm"
        label="Attendance report filters"
        (filters)="onFilters($event)"
      >
        <mat-form-field appearance="outline">
          <mat-label>From date (YYYY-MM-DD)</mat-label>
          <input matInput [formControl]="filterForm.controls.from" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>To date (YYYY-MM-DD)</mat-label>
          <input matInput [formControl]="filterForm.controls.to" />
        </mat-form-field>
        @if (isHr()) {
          <hrms-department-select label="Unit" [formControl]="filterForm.controls.departmentId" />
          <mat-form-field appearance="outline">
            <mat-label>Employee ID</mat-label>
            <input matInput [formControl]="filterForm.controls.employeeId" />
          </mat-form-field>
        }
      </hrms-filter-bar>

      @if (report(); as data) {
        <hrms-data-table
          caption="Attendance summary"
          [columns]="columns()"
          [rows]="tableRows()"
          emptyHeading="No attendance records for this period"
          emptyMessage="Choose a closed period up to 92 days ending yesterday or earlier."
        />
      }
    </hrms-report-shell>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttendanceReportPage {
  private readonly api = inject(ReportApi);
  private readonly session = inject(SessionStore);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isHr = computed(() => this.session.hasAny([Permissions.REPORT_HR]));
  protected readonly loading = signal(false);
  protected readonly error = signal<unknown>(null);
  protected readonly report = signal<AttendanceReportResponse | null>(null);
  private readonly activeFilters = signal<FilterValues>({});

  protected readonly filterForm = new FormGroup({
    from: new FormControl('2026-12-07', { nonNullable: true }),
    to: new FormControl('2026-12-18', { nonNullable: true }),
    departmentId: new FormControl<string | null>(null),
    employeeId: new FormControl('', { nonNullable: true }),
  });

  protected readonly exportFilters = computed<Record<string, string>>(() => {
    const f = this.activeFilters();
    const out: Record<string, string> = {};
    if (f['from']) out['from'] = f['from'];
    if (f['to']) out['to'] = f['to'];
    if (this.isHr()) {
      if (f['departmentId']) out['departmentId'] = f['departmentId'];
      if (f['employeeId']) out['employeeId'] = f['employeeId'];
    }
    return out;
  });

  protected readonly errorHeading = computed(() => {
    const err = this.error();
    if (err instanceof ApiError) {
      if (err.code === 'DATE_RANGE_TOO_LONG') {
        return 'Choose a period of 92 days or fewer';
      }
      if (err.code === 'PERIOD_NOT_CLOSED') {
        return 'End date must be yesterday or earlier';
      }
    }
    return 'This report could not be loaded';
  });

  protected readonly columns = computed<readonly TableColumn<AttendanceTableRow>[]>(() => {
    const metrics: TableColumn<AttendanceTableRow>[] = [
      { key: 'scheduledDays', label: 'Scheduled', value: (r) => r.scheduledDays, align: 'end' },
      { key: 'complete', label: 'Complete', value: (r) => r.complete, align: 'end' },
      {
        key: 'missingCheckOut',
        label: 'Missing out',
        value: (r) => r.missingCheckOut,
        align: 'end',
      },
      { key: 'noRecord', label: 'No record', value: (r) => r.noRecord, align: 'end' },
      { key: 'onLeave', label: 'On leave', value: (r) => r.onLeave, align: 'end' },
      { key: 'lateDays', label: 'Late', value: (r) => r.lateDays, align: 'end' },
      { key: 'correctedDays', label: 'Corrected', value: (r) => r.correctedDays, align: 'end' },
      { key: 'workMinutes', label: 'Work minutes', value: (r) => r.workMinutes, align: 'end' },
    ];
    if (this.isHr()) {
      return [
        { key: 'employee', label: 'Employee', value: (r) => r.employee?.fullName ?? null },
        { key: 'groupLabel', label: 'Unit', value: (r) => r.groupLabel },
        ...metrics,
      ];
    }
    return [{ key: 'groupLabel', label: 'Unit', value: (r) => r.groupLabel }, ...metrics];
  });

  protected readonly tableRows = computed<readonly AttendanceTableRow[]>(() =>
    (this.report()?.rows ?? []).map((row, index) => ({
      ...row,
      id: row.employee?.id ?? row.department?.id ?? `${row.groupLabel}-${index}`,
    })),
  );

  protected onFilters(values: FilterValues): void {
    this.activeFilters.set(values);
    this.load();
  }

  protected load(): void {
    const f = this.activeFilters();
    const from = f['from'] || this.filterForm.controls.from.value;
    const to = f['to'] || this.filterForm.controls.to.value;
    if (!from || !to) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.api
      .attendance({
        from,
        to,
        departmentId: this.isHr() ? f['departmentId'] : undefined,
        employeeId: this.isHr() ? f['employeeId'] : undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.report.set(data);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(err);
          this.loading.set(false);
        },
      });
  }
}
