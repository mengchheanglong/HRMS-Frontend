import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import type { EChartsCoreOption } from 'echarts/core';
import { Permissions } from '../../../core/config/permissions';
import { SessionStore } from '../../../core/services/session.store';
import { ChartComponent } from '../../../shared/components/chart.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table.component';
import { FilterBarComponent, FilterValues } from '../../../shared/components/filter-bar.component';
import { DepartmentSelectComponent } from '../../../shared/components/option-select.components';
import { ReportShellComponent } from '../components/report-shell.component';
import { StatTileComponent } from '../components/stat-tile.component';
import { HeadcountReportResponse, HeadcountRow } from '../models/report.model';
import { ReportApi } from '../services/report.api';

interface HeadcountTableRow extends HeadcountRow {
  id: string;
}

@Component({
  selector: 'hrms-headcount-report-page',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatSelectModule,
    ChartComponent,
    DataTableComponent,
    DepartmentSelectComponent,
    FilterBarComponent,
    ReportShellComponent,
    StatTileComponent,
  ],
  template: `
    <hrms-report-shell
      heading="Headcount report"
      exportPath="/reports/headcount/export"
      [exportFilters]="exportFilters()"
      exportFileName="headcount-report.csv"
      [label]="report()?.label ?? null"
      [generatedAt]="report()?.generatedAt ?? null"
      [suppressed]="report()?.totals?.suppressed ?? false"
      [loading]="loading()"
      [error]="error()"
      (retry)="load()"
    >
      @if (isHr()) {
        <hrms-filter-bar
          reportFilters
          [form]="filterForm"
          label="Headcount filters"
          (filters)="onFilters($event)"
        >
          <hrms-department-select label="Unit" [formControl]="filterForm.controls.departmentId" />
          <mat-form-field appearance="outline">
            <mat-label>Status</mat-label>
            <mat-select [formControl]="filterForm.controls.status">
              <mat-option value="">All statuses</mat-option>
              <mat-option value="ACTIVE">Active</mat-option>
              <mat-option value="INACTIVE">Inactive</mat-option>
              <mat-option value="SEPARATED">Separated</mat-option>
            </mat-select>
          </mat-form-field>
        </hrms-filter-bar>
      }

      @if (report(); as data) {
        <div class="summary-grid">
          <hrms-stat-tile
            label="Active employees"
            [value]="data.totals.suppressed ? 'Hidden: small group' : data.totals.activeLabel"
            [linkPath]="isHr() ? '/employees' : null"
          />
          @if (isHr()) {
            <hrms-stat-tile label="Inactive" [value]="data.totals.inactive ?? 0" />
            <hrms-stat-tile label="Separated" [value]="data.totals.separated ?? 0" />
            <hrms-stat-tile label="Total registered" [value]="data.totals.total ?? 0" />
          }
        </div>

        @if (chartOptions(); as opts) {
          <div class="chart-box">
            <hrms-chart [options]="opts" [summary]="chartSummary()" />
          </div>
        }

        <hrms-data-table
          caption="Headcount by organizational unit"
          [columns]="columns()"
          [rows]="tableRows()"
          emptyHeading="Only institution totals shown"
          emptyMessage="Individual units are hidden when groups are small or no records match."
        />
      }
    </hrms-report-shell>
  `,
  styles: `
    .summary-grid {
      display: grid;
      gap: var(--hrms-space-4);
      grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
      margin-bottom: var(--hrms-space-6);
    }
    .chart-box {
      margin-bottom: var(--hrms-space-6);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeadcountReportPage implements OnInit {
  private readonly api = inject(ReportApi);
  private readonly session = inject(SessionStore);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isHr = computed(() => this.session.hasAny([Permissions.REPORT_HR]));
  protected readonly loading = signal(true);
  protected readonly error = signal<unknown>(null);
  protected readonly report = signal<HeadcountReportResponse | null>(null);
  private readonly activeFilters = signal<FilterValues>({});

  protected readonly filterForm = new FormGroup({
    departmentId: new FormControl<string | null>(null),
    status: new FormControl('', { nonNullable: true }),
  });

  protected readonly exportFilters = computed<Record<string, string>>(() =>
    this.isHr() ? this.activeFilters() : {},
  );

  protected readonly columns = computed<readonly TableColumn<HeadcountTableRow>[]>(() => {
    const base: TableColumn<HeadcountTableRow>[] = [
      { key: 'groupLabel', label: 'Unit', value: (r) => r.groupLabel },
      { key: 'active', label: 'Active', value: (r) => r.active, align: 'end' },
    ];
    if (!this.isHr()) {
      return base;
    }
    return [
      ...base,
      { key: 'inactive', label: 'Inactive', value: (r) => r.inactive, align: 'end' },
      { key: 'separated', label: 'Separated', value: (r) => r.separated, align: 'end' },
      { key: 'total', label: 'Total', value: (r) => r.total, align: 'end' },
    ];
  });

  protected readonly tableRows = computed<readonly HeadcountTableRow[]>(() =>
    (this.report()?.rows ?? []).map((row, index) => ({
      ...row,
      id: row.department?.id ?? `${row.groupLabel}-${index}`,
    })),
  );

  protected readonly chartOptions = computed<EChartsCoreOption | null>(() => {
    const rows = this.report()?.rows ?? [];
    if (rows.length === 0) {
      return null;
    }
    return {
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: rows.map((r) => r.groupLabel) },
      yAxis: { type: 'value', minInterval: 1 },
      series: [{ name: 'Active', type: 'bar', data: rows.map((r) => r.active) }],
    };
  });

  protected readonly chartSummary = computed(() => {
    const rows = this.report()?.rows ?? [];
    return `Active headcount across ${rows.length} units.`;
  });

  ngOnInit(): void {
    if (!this.isHr()) {
      this.load();
    }
  }

  protected onFilters(values: FilterValues): void {
    this.activeFilters.set(values);
    this.load();
  }

  protected load(): void {
    const filters = this.isHr() ? this.activeFilters() : {};
    this.loading.set(true);
    this.error.set(null);
    this.api
      .headcount({
        departmentId: filters['departmentId'],
        status: filters['status'],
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
