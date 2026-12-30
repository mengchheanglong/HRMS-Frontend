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
import {
  CellDirective,
  DataTableComponent,
  TableColumn,
} from '../../../shared/components/data-table.component';
import { FilterBarComponent, FilterValues } from '../../../shared/components/filter-bar.component';
import { DepartmentSelectComponent } from '../../../shared/components/option-select.components';
import { HrmsDaysPipe } from '../../../shared/pipes/display.pipes';
import { ReportShellComponent } from '../components/report-shell.component';
import { LeaveReportResponse, LeaveRow } from '../models/report.model';
import { ReportApi } from '../services/report.api';

interface LeaveTableRow extends LeaveRow {
  id: string;
}

@Component({
  selector: 'hrms-leave-report-page',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    CellDirective,
    DataTableComponent,
    DepartmentSelectComponent,
    FilterBarComponent,
    HrmsDaysPipe,
    ReportShellComponent,
  ],
  template: `
    <hrms-report-shell
      heading="Leave report"
      exportPath="/reports/leave/export"
      [exportFilters]="exportFilters()"
      exportFileName="leave-report.csv"
      [label]="report()?.label ?? null"
      [generatedAt]="report()?.generatedAt ?? null"
      [suppressed]="report()?.totals?.suppressed ?? false"
      [loading]="loading()"
      [error]="error()"
      (retry)="load()"
    >
      <hrms-filter-bar
        reportFilters
        [form]="filterForm"
        label="Leave report filters"
        (filters)="onFilters($event)"
      >
        <mat-form-field appearance="outline">
          <mat-label>Year</mat-label>
          <input matInput type="number" [formControl]="filterForm.controls.year" />
        </mat-form-field>
        @if (isHr()) {
          <hrms-department-select label="Unit" [formControl]="filterForm.controls.departmentId" />
        }
      </hrms-filter-bar>

      @if (report(); as data) {
        <hrms-data-table
          caption="Leave usage summary"
          [columns]="columns()"
          [rows]="tableRows()"
          emptyHeading="No leave usage for this year"
          emptyMessage="Approved leave usage and cancelled requests will appear here."
        >
          <ng-template hrmsCell="used" let-row>
            {{ row.used | hrmsDays }}
          </ng-template>
        </hrms-data-table>
      }
    </hrms-report-shell>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaveReportPage {
  private readonly api = inject(ReportApi);
  private readonly session = inject(SessionStore);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isHr = computed(() => this.session.hasAny([Permissions.REPORT_HR]));
  protected readonly loading = signal(false);
  protected readonly error = signal<unknown>(null);
  protected readonly report = signal<LeaveReportResponse | null>(null);
  private readonly activeFilters = signal<FilterValues>({});

  protected readonly filterForm = new FormGroup({
    year: new FormControl('2026', { nonNullable: true }),
    departmentId: new FormControl<string | null>(null),
  });

  protected readonly exportFilters = computed<Record<string, string>>(() => {
    const f = this.activeFilters();
    const out: Record<string, string> = {
      year: f['year'] || this.filterForm.controls.year.value,
    };
    if (this.isHr() && f['departmentId']) {
      out['departmentId'] = f['departmentId'];
    }
    return out;
  });

  protected readonly columns = computed<readonly TableColumn<LeaveTableRow>[]>(() => {
    if (this.isHr()) {
      return [
        { key: 'employee', label: 'Employee', value: (r) => r.employee?.fullName ?? null },
        { key: 'groupLabel', label: 'Unit', value: (r) => r.groupLabel },
        { key: 'leaveType', label: 'Leave type', value: (r) => r.leaveType },
        { key: 'used', label: 'Used', align: 'end' },
        {
          key: 'cancelledRequests',
          label: 'Cancelled',
          value: (r) => r.cancelledRequests,
          align: 'end',
        },
      ];
    }
    return [
      { key: 'groupLabel', label: 'Unit', value: (r) => r.groupLabel },
      { key: 'used', label: 'Used', align: 'end' },
      {
        key: 'cancelledRequests',
        label: 'Cancelled',
        value: (r) => r.cancelledRequests,
        align: 'end',
      },
    ];
  });

  protected readonly tableRows = computed<readonly LeaveTableRow[]>(() =>
    (this.report()?.rows ?? []).map((row, index) => ({
      ...row,
      id: `${row.employee?.id ?? row.department?.id ?? row.groupLabel}-${row.leaveType ?? index}`,
    })),
  );

  protected onFilters(values: FilterValues): void {
    this.activeFilters.set(values);
    this.load();
  }

  protected load(): void {
    const f = this.activeFilters();
    const year = Number(f['year'] || this.filterForm.controls.year.value);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.api
      .leave({
        year,
        departmentId: this.isHr() ? f['departmentId'] : undefined,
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
