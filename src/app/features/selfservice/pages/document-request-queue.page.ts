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
import { requestLabel } from '../components/request-label.pipe';
import {
  DOCUMENT_REQUEST_STATUSES,
  DOCUMENT_REQUEST_TYPES,
  DocumentRequestResponse,
} from '../models/selfservice.model';
import { SelfserviceApi } from '../services/selfservice.api';

const OPEN = 'OPEN';
const ALL = 'ALL';

/** "Needs action" is both open statuses; the API accepts a repeated parameter. */
function statusFilter(value: string | undefined): readonly string[] {
  return !value || value === ALL ? [] : value === OPEN ? ['PENDING', 'APPROVED'] : [value];
}

@Component({
  selector: 'hrms-document-request-queue-page',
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
    <hrms-page-header heading="Document requests" />
    <hrms-filter-bar
      [form]="filters"
      [privateFields]="['employeeId']"
      (filters)="applied.set($event)"
    >
      <mat-form-field>
        <mat-label>Status</mat-label>
        <mat-select [formControl]="filters.controls.status">
          <mat-option value="OPEN">Needs action</mat-option>
          <mat-option value="ALL">All requests</mat-option>
          @for (status of statuses; track status) {
            <mat-option [value]="status">{{ label(status) }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <mat-form-field>
        <mat-label>Document</mat-label>
        <mat-select [formControl]="filters.controls.type">
          <mat-option value="">All documents</mat-option>
          @for (type of types; track type) {
            <mat-option [value]="type">{{ label(type) }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <hrms-department-select label="Department" [formControl]="filters.controls.departmentId" />
      <hrms-employee-picker label="Employee" [formControl]="employee" />
    </hrms-filter-bar>
    <hrms-data-table
      caption="Document requests"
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
      <ng-template hrmsCell="document" let-row>
        <a [routerLink]="['/document-requests', row.id]">{{ document(row) }}</a>
      </ng-template>
      <ng-template hrmsCell="createdAt" let-row>{{ row.createdAt | hrmsDateTime }}</ng-template>
      <ng-template hrmsCell="status" let-row>
        <hrms-status-chip
          [status]="row.status"
          [tone]="row.status === 'FULFILLED' ? 'success' : undefined"
          [label]="row.status === 'APPROVED' ? 'Approved, to upload' : undefined"
        />
      </ng-template>
    </hrms-data-table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DocumentRequestQueuePage {
  private readonly api = inject(SelfserviceApi);

  protected readonly statuses = DOCUMENT_REQUEST_STATUSES;
  protected readonly types = DOCUMENT_REQUEST_TYPES;
  protected readonly label = codeLabel;
  protected readonly document = requestLabel;
  protected readonly list = injectListQuery('createdAt,desc');
  protected readonly filters = inject(NonNullableFormBuilder).group({
    status: OPEN,
    type: '',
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
            status: statusFilter(applied['status']),
            type: applied['type'] ?? null,
            departmentId: applied['departmentId'] ?? null,
            employeeId: applied['employeeId'] ?? null,
          }
        : undefined;
    },
    stream: ({ params }) => this.api.documentRequests(params),
  });
  protected readonly rows = computed(() =>
    this.requests.hasValue() ? this.requests.value().data : [],
  );
  protected readonly columns: TableColumn<DocumentRequestResponse>[] = [
    { key: 'document', label: 'Document' },
    { key: 'employee', label: 'Employee', value: (row) => row.employee.fullName },
    { key: 'department', label: 'Department', value: (row) => row.employee.departmentName },
    { key: 'createdAt', label: 'Submitted', sortable: true },
    { key: 'waiting', label: 'Waiting', value: (row) => waitingTime(row) },
    { key: 'status', label: 'Status' },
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
