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
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import {
  CellDirective,
  DataTableComponent,
  TableColumn,
} from '../../../shared/components/data-table.component';
import { FilterBarComponent, FilterValues } from '../../../shared/components/filter-bar.component';
import { DepartmentSelectComponent } from '../../../shared/components/option-select.components';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { PageMeta } from '../../../shared/models/api.model';
import { HrmsDatePipe } from '../../../shared/pipes/display.pipes';
import { injectListQuery } from '../../../shared/utils/list-query';
import { AppointmentResponse } from '../models/employment.model';
import { EmploymentApi } from '../services/employment.api';

@Component({
  selector: 'hrms-appointment-list-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    CellDirective,
    DataTableComponent,
    DepartmentSelectComponent,
    FilterBarComponent,
    HrmsDatePipe,
    PageHeaderComponent,
    StatusChipComponent,
  ],
  template: `
    <hrms-page-header heading="Appointments">
      <a matButton="filled" routerLink="/appointments/new">Plan appointment</a>
    </hrms-page-header>

    <hrms-filter-bar [form]="filterForm" label="Appointment filters" (filters)="onFilters($event)">
      <hrms-department-select label="Unit" [formControl]="filterForm.controls.departmentId" />
      <mat-form-field appearance="outline">
        <mat-label>State</mat-label>
        <mat-select [formControl]="filterForm.controls.state">
          <mat-option value="">All states</mat-option>
          <mat-option value="PLANNED">Planned</mat-option>
          <mat-option value="CURRENT">Current</mat-option>
          <mat-option value="ENDED">Ended</mat-option>
          <mat-option value="CANCELLED">Cancelled</mat-option>
        </mat-select>
      </mat-form-field>
    </hrms-filter-bar>

    <hrms-data-table
      caption="Appointments"
      [columns]="columns"
      [rows]="rows()"
      [meta]="meta()"
      [sort]="list.sort()"
      [loading]="loading()"
      [error]="error()"
      emptyHeading="No appointments found"
      (pageChange)="list.setPage($event)"
      (sortChange)="list.setSort($event)"
      (retry)="load()"
    >
      <ng-template hrmsCell="employee" let-row>
        <a [routerLink]="['/appointments', row.id]">{{ row.employee?.fullName }}</a>
      </ng-template>
      <ng-template hrmsCell="startDate" let-row>{{ row.startDate | hrmsDate }}</ng-template>
      <ng-template hrmsCell="state" let-row>
        <hrms-status-chip [status]="row.state" />
      </ng-template>
    </hrms-data-table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppointmentListPage {
  private readonly api = inject(EmploymentApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly list = injectListQuery('startDate,desc');
  protected readonly filterForm = new FormGroup({
    departmentId: new FormControl<string | null>(null),
    state: new FormControl('', { nonNullable: true }),
  });

  protected readonly columns: readonly TableColumn<AppointmentResponse>[] = [
    { key: 'employee', label: 'Employee' },
    { key: 'position', label: 'Position', value: (r) => r.position.name },
    { key: 'department', label: 'Unit', value: (r) => r.department?.name ?? null },
    { key: 'appointmentType', label: 'Type', value: (r) => r.appointmentType },
    { key: 'startDate', label: 'Start date', sortable: true },
    { key: 'state', label: 'State' },
  ];

  protected readonly rows = signal<readonly AppointmentResponse[]>([]);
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
      .list({
        departmentId: f['departmentId'],
        state: f['state'],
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
