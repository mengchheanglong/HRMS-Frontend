import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import {
  CellDirective,
  DataTableComponent,
  TableColumn,
} from '../../../shared/components/data-table.component';
import { FilterBarComponent, FilterValues } from '../../../shared/components/filter-bar.component';
import { EmployeePickerComponent } from '../../../shared/components/employee-picker.component';
import { DepartmentSelectComponent } from '../../../shared/components/option-select.components';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { EmployeeSummary } from '../../../shared/models/api.model';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { codeLabel } from '../../../shared/utils/labels';
import { injectListQuery } from '../../../shared/utils/list-query';
import { waitingTime } from '../components/elapsed';
import {
  CATEGORY_LABELS,
  HR_REQUEST_CATEGORIES,
  HR_REQUEST_STATES,
  HrRequestResponse,
  OPEN_STATES,
} from '../models/selfservice.model';
import { SelfserviceApi } from '../services/selfservice.api';

const OPEN = 'OPEN';
const ALL = 'ALL';

/** "Needs action" is every open state; the API accepts a repeated parameter. */
function stateFilter(value: string | undefined): readonly string[] {
  return !value || value === ALL ? [] : value === OPEN ? OPEN_STATES : [value];
}

@Component({
  selector: 'hrms-hr-request-queue-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatSelectModule,
    CellDirective,
    DataTableComponent,
    DepartmentSelectComponent,
    EmployeePickerComponent,
    FilterBarComponent,
    PageHeaderComponent,
    StatusChipComponent,
    HrmsDateTimePipe,
  ],
  template: `
    <hrms-page-header heading="HR requests" />
    <hrms-filter-bar
      [form]="filters"
      [privateFields]="['employeeId']"
      (filters)="applied.set($event)"
    >
      <mat-form-field>
        <mat-label>Status</mat-label>
        <mat-select [formControl]="filters.controls.state">
          <mat-option value="OPEN">Needs action</mat-option>
          <mat-option value="ALL">All requests</mat-option>
          @for (state of states; track state) {
            <mat-option [value]="state">{{ label(state) }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <mat-form-field>
        <mat-label>Category</mat-label>
        <mat-select [formControl]="filters.controls.category">
          <mat-option value="">All categories</mat-option>
          @for (category of categories; track category) {
            <mat-option [value]="category">{{ labels[category] }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <hrms-department-select label="Unit" [formControl]="filters.controls.departmentId" />
      <hrms-employee-picker label="Employee" [formControl]="employee" />
    </hrms-filter-bar>
    <hrms-data-table
      caption="HR requests"
      [columns]="columns"
      [rows]="rows()"
      [loading]="requests.isLoading()"
      [error]="requests.error()"
      [meta]="requests.hasValue() ? requests.value().meta : undefined"
      [sort]="list.sort()"
      emptyHeading="No requests here"
      emptyMessage="New requests from staff appear here. Choose All requests to see older ones."
      (pageChange)="list.setPage($event)"
      (sortChange)="list.setSort($event)"
      (retry)="requests.reload()"
    >
      <ng-template hrmsCell="subject" let-row>
        <a [routerLink]="['/hr-requests', row.id]">{{ row.subject }}</a>
      </ng-template>
      <ng-template hrmsCell="createdAt" let-row>{{ row.createdAt | hrmsDateTime }}</ng-template>
      <ng-template hrmsCell="state" let-row>
        <hrms-status-chip
          [status]="row.state"
          [tone]="row.state === 'IN_REVIEW' ? 'warning' : undefined"
        />
      </ng-template>
    </hrms-data-table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HrRequestQueuePage {
  private readonly api = inject(SelfserviceApi);

  protected readonly states = HR_REQUEST_STATES;
  protected readonly categories = HR_REQUEST_CATEGORIES;
  protected readonly label = codeLabel;
  protected readonly labels = CATEGORY_LABELS;
  protected readonly list = injectListQuery('createdAt,desc');
  protected readonly filters = inject(NonNullableFormBuilder).group({
    state: OPEN,
    category: '',
    departmentId: new FormControl<string | null>(null),
    employeeId: new FormControl<string | null>(null),
  });
  /** The picker holds a person; the filter needs only the ID. It stays out of the address. */
  protected readonly employee = new FormControl<EmployeeSummary | null>(null);
  /** Null until the filter bar has read the address, so the list loads once. */
  protected readonly applied = signal<FilterValues | null>(null);

  protected readonly requests = rxResource({
    params: () => {
      const applied = this.applied();
      return applied
        ? {
            page: this.list.page(),
            size: this.list.size(),
            sort: this.list.sort(),
            state: stateFilter(applied['state']),
            category: applied['category'] ?? null,
            departmentId: applied['departmentId'] ?? null,
            employeeId: applied['employeeId'] ?? null,
          }
        : undefined;
    },
    stream: ({ params }) => this.api.requests(params),
  });
  protected readonly rows = computed(() =>
    this.requests.hasValue() ? this.requests.value().data : [],
  );
  protected readonly columns: TableColumn<HrRequestResponse>[] = [
    { key: 'subject', label: 'Subject' },
    { key: 'category', label: 'Category', value: (row) => CATEGORY_LABELS[row.category] },
    { key: 'employee', label: 'Employee', value: (row) => row.employee.fullName },
    { key: 'department', label: 'Unit', value: (row) => row.employee.departmentName },
    { key: 'createdAt', label: 'Submitted', sortable: true },
    { key: 'waiting', label: 'Waiting', value: (row) => waitingTime(row) },
    { key: 'assignedTo', label: 'Officer', value: (row) => row.assignedTo?.name ?? null },
    { key: 'state', label: 'Status' },
  ];

  constructor() {
    const { employeeId } = this.filters.controls;
    this.employee.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((employee) => employeeId.setValue(employee?.id ?? null));
    // Clear filters resets the ID, so empty the picker too.
    employeeId.valueChanges.pipe(takeUntilDestroyed()).subscribe((id) => {
      if (!id && this.employee.value) {
        this.employee.reset(null, { emitEvent: false });
      }
    });
  }
}
