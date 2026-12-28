import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  CellDirective,
  DataTableComponent,
  TableColumn,
} from '../../../shared/components/data-table.component';
import { FilterBarComponent, FilterValues } from '../../../shared/components/filter-bar.component';
import { Breadcrumb, PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent, StatusTone } from '../../../shared/components/status-chip.component';
import { PageMeta } from '../../../shared/models/api.model';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { injectListQuery } from '../../../shared/utils/list-query';
import { IntegrationAccessLogResponse } from '../models/integration.model';
import { IntegrationApi } from '../services/integration.api';

@Component({
  selector: 'hrms-access-log-page',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    CellDirective,
    DataTableComponent,
    FilterBarComponent,
    PageHeaderComponent,
    StatusChipComponent,
    HrmsDateTimePipe,
  ],
  template: `
    <hrms-page-header heading="Integration access log" [breadcrumbs]="breadcrumbs" />

    <hrms-filter-bar [form]="filterForm" label="Access log filters" (filters)="onFilters($event)">
      <mat-form-field appearance="outline">
        <mat-label>Correlation ID</mat-label>
        <input matInput [formControl]="filterForm.controls.correlationId" />
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Caller</mat-label>
        <input matInput [formControl]="filterForm.controls.caller" />
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Operation</mat-label>
        <mat-select [formControl]="filterForm.controls.operation">
          <mat-option value="">All operations</mat-option>
          <mat-option value="LIST_EMPLOYEE_STATUSES">Employee statuses</mat-option>
          <mat-option value="LIST_ORG_UNITS">Org units</mat-option>
          <mat-option value="LIST_EMPLOYEE_DIRECTORY">Employee directory</mat-option>
          <mat-option value="LIST_AVAILABILITY">Availability</mat-option>
        </mat-select>
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>HTTP status</mat-label>
        <input matInput type="number" [formControl]="filterForm.controls.httpStatus" />
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>From date (YYYY-MM-DD)</mat-label>
        <input matInput [formControl]="filterForm.controls.from" />
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>To date (YYYY-MM-DD)</mat-label>
        <input matInput [formControl]="filterForm.controls.to" />
      </mat-form-field>
    </hrms-filter-bar>

    <hrms-data-table
      caption="Integration access log"
      [columns]="columns"
      [rows]="rows()"
      [meta]="meta()"
      [sort]="list.sort()"
      [loading]="loading()"
      [error]="error()"
      emptyHeading="No access log entries"
      emptyMessage="Service API requests matching these filters will appear here."
      (pageChange)="list.setPage($event)"
      (sortChange)="list.setSort($event)"
      (retry)="load()"
    >
      <ng-template hrmsCell="occurredAt" let-row>
        {{ row.occurredAt | hrmsDateTime }}
      </ng-template>
      <ng-template hrmsCell="httpStatus" let-row>
        <hrms-status-chip
          [status]="'' + row.httpStatus"
          [label]="'' + row.httpStatus"
          [tone]="statusTone(row.httpStatus)"
        />
      </ng-template>
    </hrms-data-table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccessLogPage {
  private readonly api = inject(IntegrationApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly breadcrumbs: readonly Breadcrumb[] = [
    { label: 'Service integration', path: '/admin/integration' },
  ];

  protected readonly list = injectListQuery('occurredAt,desc');

  protected readonly filterForm = new FormGroup({
    correlationId: new FormControl('', { nonNullable: true }),
    caller: new FormControl('', { nonNullable: true }),
    operation: new FormControl('', { nonNullable: true }),
    httpStatus: new FormControl('', { nonNullable: true }),
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl('', { nonNullable: true }),
  });

  protected readonly columns: readonly TableColumn<IntegrationAccessLogResponse>[] = [
    { key: 'occurredAt', label: 'Time', sortable: true },
    { key: 'caller', label: 'Caller', value: (row) => row.caller },
    { key: 'operation', label: 'Operation', value: (row) => row.operation },
    { key: 'httpStatus', label: 'Status' },
    { key: 'code', label: 'Code', value: (row) => row.code },
    { key: 'correlationId', label: 'Correlation ID', value: (row) => row.correlationId },
    { key: 'recordCount', label: 'Records', value: (row) => row.recordCount, align: 'end' },
    { key: 'durationMs', label: 'Duration (ms)', value: (row) => row.durationMs, align: 'end' },
  ];

  protected readonly rows = signal<readonly IntegrationAccessLogResponse[]>([]);
  protected readonly meta = signal<PageMeta | undefined>(undefined);
  protected readonly loading = signal(false);
  protected readonly error = signal<unknown>(null);
  private readonly filters = signal<FilterValues | null>(null);

  constructor() {
    effect(() => {
      if (this.filters() !== null) {
        this.list.page();
        this.list.size();
        this.list.sort();
        this.load();
      }
    });
  }

  protected onFilters(values: FilterValues): void {
    this.filters.set(values);
  }

  protected load(): void {
    const activeFilters = this.filters() ?? {};
    this.loading.set(true);
    this.error.set(null);
    this.api
      .accessLog({
        correlationId: activeFilters['correlationId'],
        caller: activeFilters['caller'],
        operation: activeFilters['operation'],
        httpStatus: activeFilters['httpStatus'],
        from: activeFilters['from'],
        to: activeFilters['to'],
        page: this.list.page(),
        size: this.list.size(),
        sort: this.list.sort(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.rows.set(response.data);
          this.meta.set(response.meta);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(err);
          this.loading.set(false);
        },
      });
  }

  protected statusTone(httpStatus: number): StatusTone {
    if (httpStatus >= 200 && httpStatus < 300) {
      return 'success';
    }
    if (httpStatus >= 500) {
      return 'danger';
    }
    return 'warning';
  }
}
