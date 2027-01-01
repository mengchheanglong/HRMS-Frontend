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
import { RouterLink } from '@angular/router';
import {
  CellDirective,
  DataTableComponent,
  TableColumn,
} from '../../../shared/components/data-table.component';
import { FilterBarComponent, FilterValues } from '../../../shared/components/filter-bar.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { PageMeta } from '../../../shared/models/api.model';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { injectListQuery } from '../../../shared/utils/list-query';
import { AuditEventResponse } from '../models/administration.model';
import { AdministrationApi } from '../services/administration.api';

@Component({
  selector: 'hrms-audit-log-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    CellDirective,
    DataTableComponent,
    FilterBarComponent,
    HrmsDateTimePipe,
    PageHeaderComponent,
    StatusChipComponent,
  ],
  template: `
    <hrms-page-header heading="Audit log" />

    <hrms-filter-bar [form]="filterForm" label="Audit log filters" (filters)="onFilters($event)">
      <mat-form-field appearance="outline">
        <mat-label>Action</mat-label>
        <input matInput [formControl]="filterForm.controls.action" />
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Record type</mat-label>
        <input matInput [formControl]="filterForm.controls.recordType" />
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Correlation ID</mat-label>
        <input matInput [formControl]="filterForm.controls.correlationId" />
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
      caption="Audit events"
      [columns]="columns"
      [rows]="rows()"
      [meta]="meta()"
      [sort]="list.sort()"
      [loading]="loading()"
      [error]="error()"
      emptyHeading="No audit events found"
      (pageChange)="list.setPage($event)"
      (sortChange)="list.setSort($event)"
      (retry)="load()"
    >
      <ng-template hrmsCell="occurredAt" let-row>
        <a [routerLink]="['/admin/audit', row.id]">{{ row.occurredAt | hrmsDateTime }}</a>
      </ng-template>
      <ng-template hrmsCell="outcome" let-row>
        <hrms-status-chip [status]="row.outcome" />
      </ng-template>
    </hrms-data-table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuditLogPage {
  private readonly api = inject(AdministrationApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly list = injectListQuery('occurredAt,desc');
  protected readonly filterForm = new FormGroup({
    action: new FormControl('', { nonNullable: true }),
    recordType: new FormControl('', { nonNullable: true }),
    correlationId: new FormControl('', { nonNullable: true }),
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl('', { nonNullable: true }),
  });

  protected readonly columns: readonly TableColumn<AuditEventResponse>[] = [
    { key: 'occurredAt', label: 'Time', sortable: true },
    { key: 'actor', label: 'Actor', value: (r) => r.actor?.name ?? r.service },
    { key: 'action', label: 'Action', value: (r) => r.action },
    { key: 'recordType', label: 'Record type', value: (r) => r.recordType },
    { key: 'subjectEmployee', label: 'Subject', value: (r) => r.subjectEmployee?.name ?? null },
    { key: 'outcome', label: 'Outcome' },
  ];

  protected readonly rows = signal<readonly AuditEventResponse[]>([]);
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
    const f = this.filters() ?? {};
    this.loading.set(true);
    this.error.set(null);
    this.api
      .searchAudit({
        action: f['action'],
        recordType: f['recordType'],
        correlationId: f['correlationId'],
        from: f['from'],
        to: f['to'],
        page: this.list.page(),
        size: this.list.size(),
        sort: this.list.sort(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.rows.set(res.data);
          this.meta.set(res.meta);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(err);
          this.loading.set(false);
        },
      });
  }
}
