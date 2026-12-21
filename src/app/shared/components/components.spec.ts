import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DateAdapter, MAT_DATE_FORMATS, MATERIAL_ANIMATIONS } from '@angular/material/core';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Permission } from '../../core/config/permissions';
import { SessionStore } from '../../core/services/session.store';
import { CanDirective } from '../directives/can.directive';
import { EmployeeSummary } from '../models/api.model';
import { HRMS_DATE_FORMATS, HrmsDateAdapter } from '../utils/dates';
import { dateOrder } from '../utils/forms';
import { injectListQuery } from '../utils/list-query';
import { ChartComponent } from './chart.component';
import { CsvExportButtonComponent } from './csv-export-button.component';
import { CellDirective, DataTableComponent, TableColumn } from './data-table.component';
import { DateRangeComponent } from './date-range.component';
import { Dialogs } from './dialogs';
import { EmployeePickerComponent } from './employee-picker.component';
import { FileUploadComponent } from './file-upload.component';
import { FilterBarComponent, FilterValues } from './filter-bar.component';
import { DepartmentSelectComponent, PositionSelectComponent } from './option-select.components';
import { StatusChipComponent } from './status-chip.component';

interface Row {
  id: string;
  name: string;
  hours: number | null;
  status: string;
}

@Component({
  imports: [
    ReactiveFormsModule,
    CanDirective,
    CellDirective,
    ChartComponent,
    CsvExportButtonComponent,
    DataTableComponent,
    DateRangeComponent,
    DepartmentSelectComponent,
    EmployeePickerComponent,
    FileUploadComponent,
    FilterBarComponent,
    PositionSelectComponent,
    StatusChipComponent,
  ],
  template: `
    <hrms-filter-bar [form]="filters" (filters)="applied.set($event)">
      <input aria-label="Status" [formControl]="filters.controls.status" />
    </hrms-filter-bar>
    <hrms-data-table caption="People" [columns]="columns" [rows]="rows()" [error]="error()">
      <ng-template hrmsCell="status" let-row
        ><hrms-status-chip [status]="row.status"
      /></ng-template>
    </hrms-data-table>
    <form [formGroup]="form">
      <hrms-employee-picker label="Employee" formControlName="employee" />
      <hrms-department-select label="Department" formControlName="department" />
      <hrms-position-select
        label="Position"
        formControlName="position"
        [departmentId]="form.controls.department.value"
      />
      <hrms-file-upload label="Certificate" formControlName="file" [maxMegabytes]="1" />
    </form>
    <hrms-date-range [group]="dates" />
    <hrms-csv-export-button path="/reports/headcount/export" />
    <button *hrmsCan="permission" type="button">Manage payroll</button>
    @if (chart()) {
      <hrms-chart [options]="{ series: [] }" summary="Ten people" />
    }
  `,
})
class HostPage {
  readonly list = injectListQuery('name,asc');
  readonly permission: Permission = 'payroll:manage';
  readonly filters = new FormGroup({
    q: new FormControl('', { nonNullable: true }),
    status: new FormControl('', { nonNullable: true }),
  });
  readonly applied = signal<FilterValues | null>(null);
  readonly columns: TableColumn<Row>[] = [
    { key: 'name', label: 'Name', value: (row) => row.name, sortable: true },
    { key: 'hours', label: 'Hours', value: (row) => row.hours, align: 'end' },
    { key: 'status', label: 'Status' },
  ];
  readonly rows = signal<Row[]>([]);
  readonly error = signal<unknown>(null);
  readonly chart = signal(false);
  readonly form = new FormGroup({
    employee: new FormControl<EmployeeSummary | null>(null, Validators.required),
    department: new FormControl<string | null>(null),
    position: new FormControl<string | null>(null),
    file: new FormControl<File | null>(null, Validators.required),
  });
  readonly dates = new FormGroup(
    { from: new FormControl<Date | null>(null), to: new FormControl<Date | null>(null) },
    { validators: dateOrder },
  );
}

describe('shared components', () => {
  let page: HostPage;
  let element: HTMLElement;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'people', component: HostPage }]),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: DateAdapter, useClass: HrmsDateAdapter },
        { provide: MAT_DATE_FORMATS, useValue: HRMS_DATE_FORMATS },
      ],
    });
    harness = await RouterTestingHarness.create();
    page = await harness.navigateByUrl('/people?status=ACTIVE', HostPage);
    element = harness.routeNativeElement as HTMLElement;
    harness.detectChanges();
  });

  it('reads filters from the address and never writes search text to it', async () => {
    expect(page.applied()).toEqual({ status: 'ACTIVE' });
    vi.useFakeTimers();
    page.filters.setValue({ q: 'Sokha', status: 'INACTIVE' });
    await vi.advanceTimersByTimeAsync(300);
    vi.useRealTimers();
    expect(page.applied()).toEqual({ q: 'Sokha', status: 'INACTIVE' });
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/people?status=INACTIVE'));
  });

  it('keeps page, size and sort in the address, and a new filter returns to the first page', async () => {
    const { list } = page;
    const url = () => TestBed.inject(Router).url;
    expect([list.page(), list.size(), list.sort()]).toEqual([0, 20, 'name,asc']);
    list.setPage({ page: 2, size: 50 });
    await vi.waitFor(() => expect(url()).toBe('/people?status=ACTIVE&page=2&size=50'));
    expect([list.page(), list.size()]).toEqual([2, 50]);
    list.setSort('name,desc');
    await vi.waitFor(() => expect(list.sort()).toBe('name,desc'));
    expect(list.page()).toBe(0);
    list.setPage({ page: 1, size: 50 });
    await vi.waitFor(() => expect(list.page()).toBe(1));
    page.filters.controls.status.setValue('INACTIVE');
    await vi.waitFor(() => expect(list.page()).toBe(0));
    expect(url()).toContain('status=INACTIVE');
    await harness.navigateByUrl('/people?page=-1&size=7');
    expect([list.page(), list.size()]).toEqual([0, 20]);
  });

  it('shows the empty, error and content states of a table', () => {
    const table = () => element.querySelector('hrms-data-table')?.textContent ?? '';
    expect(table()).toContain('Nothing to show');
    page.error.set(new Error('x'));
    harness.detectChanges();
    expect(table()).toContain('Retry');
    page.error.set(null);
    page.rows.set([
      { id: '1', name: 'Demo Person', hours: 0, status: 'ACTIVE' },
      { id: '2', name: 'Second Person', hours: null, status: 'FULL_TIME' },
    ]);
    harness.detectChanges();
    const cells = [...element.querySelectorAll('tbody tr')].map((row) =>
      [...row.querySelectorAll('td')].map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim()),
    );
    expect(cells).toEqual([
      ['Name Demo Person', 'Hours 0', 'StatusActive'],
      ['Name Second Person', 'Hours—Not set', 'StatusFull time'],
    ]);
    expect(element.querySelector('hrms-status-chip')?.classList).toContain('success');
  });

  it('refuses a file of the wrong type or size before upload', () => {
    const input = element.querySelector<HTMLInputElement>('input[type=file]')!;
    const choose = (file: File) => {
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      input.dispatchEvent(new Event('change'));
      harness.detectChanges();
    };
    choose(new File(['x'], 'cv.exe'));
    expect(page.form.controls.file.value).toBeNull();
    expect(element.textContent).toContain('Choose a file of type .pdf');
    choose(new File([new Uint8Array(1024 * 1024 + 1)], 'cv.pdf'));
    expect(page.form.controls.file.value).toBeNull();
    choose(new File(['x'], 'CV.PDF'));
    expect(page.form.controls.file.value?.name).toBe('CV.PDF');
  });

  it('clears the chosen employee when the text changes', async () => {
    const input = element.querySelector<HTMLInputElement>('hrms-employee-picker input')!;
    page.form.controls.employee.setValue({
      id: '1',
      staffNo: 'KIT-0001',
      fullName: 'Demo Person',
      departmentName: null,
      positionTitle: null,
    });
    harness.detectChanges();
    expect(input.value).toBe('Demo Person (KIT-0001)');
    vi.useFakeTimers();
    input.value = 'Demo';
    input.dispatchEvent(new Event('input'));
    await vi.advanceTimersByTimeAsync(250);
    vi.useRealTimers();
    expect(page.form.controls.employee.value).toBeNull();
    TestBed.inject(HttpTestingController).expectOne('/api/v1/employees/lookup?q=Demo&size=10');
  });

  it('AUTH-04 shows an action only while the user has the permission', () => {
    const button = () => element.textContent?.includes('Manage payroll');
    expect(button()).toBe(false);
    TestBed.inject(SessionStore).setUser({
      id: 'u1',
      username: 'demo',
      email: 'demo@example.com',
      employee: null,
      roles: [],
      permissions: ['payroll:manage'],
      managedDepartmentIds: [],
      mustChangePassword: false,
    });
    harness.detectChanges();
    expect(button()).toBe(true);
    TestBed.inject(SessionStore).clear();
    harness.detectChanges();
    expect(button()).toBe(false);
  });

  it('asks for a reason and does not accept spaces', async () => {
    let answer: string | null | undefined;
    TestBed.inject(Dialogs)
      .askReason({
        heading: 'Reject leave?',
        message: 'The employee sees it.',
        action: 'Reject leave',
      })
      .subscribe((reason) => (answer = reason));
    await vi.waitFor(() =>
      expect(document.querySelector('hrms-reason-dialog')?.textContent).toContain('Reject leave'),
    );
    const dialog = document.querySelector('hrms-reason-dialog')!;
    const area = dialog.querySelector('textarea')!;
    const submit = (text: string) => {
      area.value = text;
      area.dispatchEvent(new Event('input'));
      dialog.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    };
    submit('   ');
    expect(document.querySelector('hrms-reason-dialog')).not.toBeNull();
    submit(' Not enough staff ');
    await vi.waitFor(() => expect(answer).toBe('Not enough staff'));
  });
});
