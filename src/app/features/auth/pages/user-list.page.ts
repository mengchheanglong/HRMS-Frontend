import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { Permissions } from '../../../core/config/permissions';
import { SessionStore } from '../../../core/services/session.store';
import {
  CellDirective,
  DataTableComponent,
  TableColumn,
} from '../../../shared/components/data-table.component';
import { FilterBarComponent, FilterValues } from '../../../shared/components/filter-bar.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { codeLabel } from '../../../shared/utils/labels';
import { injectListQuery } from '../../../shared/utils/list-query';
import { UserResponse } from '../models/user-admin.model';
import { UserAdminApi } from '../services/user-admin.api';
import { userAdminError } from '../services/user-admin-errors';

@Component({
  selector: 'hrms-user-list-page',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    PageHeaderComponent,
    DataTableComponent,
    CellDirective,
    FilterBarComponent,
    StatusChipComponent,
    HrmsDateTimePipe,
  ],
  templateUrl: './user-list.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserListPage {
  private readonly api = inject(UserAdminApi);
  private readonly session = inject(SessionStore);
  private readonly filters = signal<FilterValues>({});
  private readonly listRetry = signal(0);
  private readonly roleRetry = signal(0);
  protected readonly paging = injectListQuery('username,asc');
  protected readonly form = inject(NonNullableFormBuilder).group({ q: '', status: '', role: '' });
  protected readonly columns: TableColumn<UserResponse>[] = [
    { key: 'username', label: 'Username', sortable: true },
    { key: 'email', label: 'Email', value: (user) => user.email },
    { key: 'employee', label: 'Employee', value: (user) => user.employee?.fullName ?? null },
    { key: 'roles', label: 'Roles', value: (user) => user.roles.map(codeLabel).join(', ') },
    { key: 'status', label: 'Status' },
    { key: 'lastLoginAt', label: 'Last sign-in', sortable: true },
  ];

  protected readonly result = toSignal(
    toObservable(
      computed(() => ({
        revision: this.listRetry(),
        page: this.paging.page(),
        size: this.paging.size(),
        sort: this.paging.sort(),
        filters: this.filters(),
      })),
    ).pipe(
      switchMap(({ filters, page, size, sort }) =>
        this.api
          .list({
            page,
            size,
            sort,
            q: Array.from(filters['q'] ?? '').length >= 2 ? filters['q'] : undefined,
            status: filters['status'],
            role: filters['role'],
          })
          .pipe(
            map((result) => ({ result, error: null, loading: false })),
            catchError((error: unknown) => of({ result: null, error, loading: false })),
            startWith({ result: null, error: null, loading: true }),
          ),
      ),
    ),
    { initialValue: { result: null, error: null, loading: true } },
  );

  protected readonly canListRoles = computed(() => this.session.hasAny([Permissions.ROLE_ASSIGN]));
  protected readonly roleError = signal('');
  protected readonly roles = toSignal(
    toObservable(computed(() => ({ allowed: this.canListRoles(), retry: this.roleRetry() }))).pipe(
      switchMap(({ allowed }) => {
        this.roleError.set('');
        return allowed
          ? this.api.roles().pipe(
              catchError((error: unknown) => {
                this.roleError.set(userAdminError(error));
                return of([]);
              }),
            )
          : of([]);
      }),
    ),
    { initialValue: [] },
  );

  protected setFilters(filters: FilterValues): void {
    this.filters.set(filters);
  }

  protected retryList(): void {
    this.listRetry.update((value) => value + 1);
  }

  protected retryRoles(): void {
    this.roleRetry.update((value) => value + 1);
  }
}
