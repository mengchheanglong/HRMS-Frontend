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
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { Permissions } from '../../../core/config/permissions';
import {
  CellDirective,
  DataTableComponent,
  TableColumn,
} from '../../../shared/components/data-table.component';
import { FilterBarComponent, FilterValues } from '../../../shared/components/filter-bar.component';
import { DepartmentSelectComponent } from '../../../shared/components/option-select.components';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { CanDirective } from '../../../shared/directives/can.directive';
import { PageMeta } from '../../../shared/models/api.model';
import { injectListQuery } from '../../../shared/utils/list-query';
import { EmployeeResponse } from '../models/employee.model';
import { EmployeeApi } from '../services/employee.api';

@Component({
  selector: 'hrms-employee-list-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    CanDirective,
    CellDirective,
    DataTableComponent,
    DepartmentSelectComponent,
    FilterBarComponent,
    PageHeaderComponent,
    StatusChipComponent,
  ],
  template: `
    <hrms-page-header heading="Employees">
      <a *hrmsCan="writePermission" matButton="filled" routerLink="/employees/new">New employee</a>
    </hrms-page-header>

    <hrms-filter-bar [form]="filterForm" label="Employee filters" (filters)="onFilters($event)">
      <mat-form-field appearance="outline">
        <mat-label>Search name or staff number</mat-label>
        <input matInput [formControl]="filterForm.controls.q" />
      </mat-form-field>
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
      <mat-form-field appearance="outline">
        <mat-label>Record state</mat-label>
        <mat-select [formControl]="filterForm.controls.recordState">
          <mat-option value="">All states</mat-option>
          <mat-option value="REGISTERED">Registered</mat-option>
          <mat-option value="DRAFT">Draft</mat-option>
          <mat-option value="DISCARDED">Discarded</mat-option>
        </mat-select>
      </mat-form-field>
    </hrms-filter-bar>

    <hrms-data-table
      caption="Employees"
      [columns]="columns"
      [rows]="rows()"
      [meta]="meta()"
      [sort]="list.sort()"
      [loading]="loading()"
      [error]="error()"
      emptyHeading="No employees found"
      (pageChange)="list.setPage($event)"
      (sortChange)="list.setSort($event)"
      (retry)="load()"
    >
      <ng-template hrmsCell="fullName" let-row>
        <a [routerLink]="['/employees', row.id]">{{ row.fullName }}</a>
      </ng-template>
      <ng-template hrmsCell="status" let-row>
        <hrms-status-chip [status]="row.status ?? row.recordState" />
      </ng-template>
    </hrms-data-table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeListPage {
  private readonly api = inject(EmployeeApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly writePermission = Permissions.EMPLOYEE_WRITE;
  protected readonly list = injectListQuery('fullName,asc');
  protected readonly filterForm = new FormGroup({
    q: new FormControl('', { nonNullable: true }),
    departmentId: new FormControl<string | null>(null),
    status: new FormControl('', { nonNullable: true }),
    recordState: new FormControl('', { nonNullable: true }),
  });

  protected readonly columns: readonly TableColumn<EmployeeResponse>[] = [
    { key: 'staffNo', label: 'Staff no', value: (r) => r.staffNo, sortable: true },
    { key: 'fullName', label: 'Full name', sortable: true },
    { key: 'department', label: 'Unit', value: (r) => r.department?.name ?? null },
    { key: 'position', label: 'Position', value: (r) => r.position?.name ?? null },
    { key: 'status', label: 'Status' },
  ];

  protected readonly rows = signal<readonly EmployeeResponse[]>([]);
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
        q: f['q'],
        departmentId: f['departmentId'],
        status: f['status'],
        recordState: f['recordState'],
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
