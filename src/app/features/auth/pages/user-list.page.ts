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
import { UserResponse } from '../models/user-admin.model';
import { UserAdminApi } from '../services/user-admin.api';

@Component({
  selector: 'hrms-user-list-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    CellDirective,
    DataTableComponent,
    FilterBarComponent,
    HrmsDateTimePipe,
    PageHeaderComponent,
    StatusChipComponent,
  ],
  template: `
    <hrms-page-header heading="User accounts">
      <a matButton="filled" routerLink="/admin/users/new">Create account</a>
    </hrms-page-header>

    <hrms-filter-bar [form]="filterForm" label="User filters" (filters)="onFilters($event)">
      <mat-form-field appearance="outline">
        <mat-label>Search username or email</mat-label>
        <input matInput [formControl]="filterForm.controls.q" />
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Status</mat-label>
        <mat-select [formControl]="filterForm.controls.status">
          <mat-option value="">All statuses</mat-option>
          <mat-option value="ACTIVE">Active</mat-option>
          <mat-option value="DEACTIVATED">Deactivated</mat-option>
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Role</mat-label>
        <mat-select [formControl]="filterForm.controls.role">
          <mat-option value="">All roles</mat-option>
          <mat-option value="EMPLOYEE">Employee</mat-option>
          <mat-option value="SUPERVISOR">Supervisor</mat-option>
          <mat-option value="HR_OFFICER">HR officer</mat-option>
          <mat-option value="LEADERSHIP_VIEWER">Leadership viewer</mat-option>
          <mat-option value="TECH_OPERATOR">Technical operator</mat-option>
        </mat-select>
      </mat-form-field>
    </hrms-filter-bar>

    <hrms-data-table
      caption="User accounts"
      [columns]="columns"
      [rows]="rows()"
      [meta]="meta()"
      [sort]="list.sort()"
      [loading]="loading()"
      [error]="error()"
      emptyHeading="No user accounts found"
      (pageChange)="list.setPage($event)"
      (sortChange)="list.setSort($event)"
      (retry)="load()"
    >
      <ng-template hrmsCell="username" let-row>
        <a [routerLink]="['/admin/users', row.id]">{{ row.username }}</a>
      </ng-template>
      <ng-template hrmsCell="status" let-row>
        <hrms-status-chip [status]="row.status" />
      </ng-template>
      <ng-template hrmsCell="lastLoginAt" let-row>
        {{ row.lastLoginAt | hrmsDateTime }}
      </ng-template>
    </hrms-data-table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserListPage {
  private readonly api = inject(UserAdminApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly list = injectListQuery('username,asc');
  protected readonly filterForm = new FormGroup({
    q: new FormControl('', { nonNullable: true }),
    status: new FormControl('', { nonNullable: true }),
    role: new FormControl('', { nonNullable: true }),
  });

  protected readonly columns: readonly TableColumn<UserResponse>[] = [
    { key: 'username', label: 'Username', sortable: true },
    { key: 'email', label: 'Email', value: (r) => r.email },
    { key: 'employee', label: 'Linked employee', value: (r) => r.employee?.fullName ?? null },
    { key: 'roles', label: 'Roles', value: (r) => r.roles.join(', ') },
    { key: 'status', label: 'Status' },
    { key: 'lastLoginAt', label: 'Last sign-in', sortable: true },
  ];

  protected readonly rows = signal<readonly UserResponse[]>([]);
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
        status: f['status'],
        role: f['role'],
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
