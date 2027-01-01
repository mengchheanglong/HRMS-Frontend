import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  CellDirective,
  DataTableComponent,
  TableColumn,
} from '../../../shared/components/data-table.component';
import { Dialogs } from '../../../shared/components/dialogs';
import { EmployeePickerComponent } from '../../../shared/components/employee-picker.component';
import { Breadcrumb, PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError, EmployeeSummary } from '../../../shared/models/api.model';
import { HrmsDatePipe } from '../../../shared/pipes/display.pipes';
import { ReportingLineResponse } from '../models/organization.model';
import { OrganizationApi } from '../services/organization.api';

@Component({
  selector: 'hrms-reporting-line-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    CellDirective,
    DataTableComponent,
    EmployeePickerComponent,
    HrmsDatePipe,
    PageHeaderComponent,
    StatusChipComponent,
  ],
  template: `
    <hrms-page-header heading="Direct reporting lines" [breadcrumbs]="breadcrumbs" />

    <mat-card appearance="outlined" class="assign-card">
      <mat-card-header><mat-card-title>Assign or replace supervisor</mat-card-title></mat-card-header>
      <mat-card-content>
        <form [formGroup]="form" (ngSubmit)="assign()" class="hrms-form" novalidate>
          <hrms-employee-picker label="Employee" formControlName="employee" />
          <hrms-employee-picker label="Supervisor" formControlName="supervisor" />
          <mat-form-field appearance="outline">
            <mat-label>Start date (YYYY-MM-DD)</mat-label>
            <input matInput formControlName="startedOn" required />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Reason</mat-label>
            <input matInput formControlName="reason" required />
          </mat-form-field>
          <div class="hrms-form-wide hrms-actions">
            <button matButton="filled" type="submit" [disabled]="saving()">Save reporting line</button>
          </div>
        </form>
      </mat-card-content>
    </mat-card>

    <hrms-data-table
      caption="Active reporting lines"
      [columns]="columns"
      [rows]="rows()"
      [loading]="loading()"
      [error]="error()"
      emptyHeading="No active reporting lines"
      (retry)="load()"
    >
      <ng-template hrmsCell="startedOn" let-row>{{ row.startedOn | hrmsDate }}</ng-template>
      <ng-template hrmsCell="eligible" let-row>
        <hrms-status-chip
          [status]="row.supervisorEligible ? 'ACTIVE' : 'PENDING'"
          [label]="row.supervisorEligible ? 'Eligible' : 'Not eligible'"
          [tone]="row.supervisorEligible ? 'success' : 'warning'"
        />
      </ng-template>
      <ng-template hrmsCell="actions" let-row>
        @if (!row.endedOn) {
          <button matButton="outlined" type="button" (click)="endLine(row)">End line</button>
        }
      </ng-template>
    </hrms-data-table>
  `,
  styles: `
    .assign-card {
      margin-bottom: var(--hrms-space-6);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportingLinePage implements OnInit {
  private readonly api = inject(OrganizationApi);
  private readonly dialogs = inject(Dialogs);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly breadcrumbs: readonly Breadcrumb[] = [
    { label: 'Organization', path: '/organization' },
  ];
  protected readonly columns: readonly TableColumn<ReportingLineResponse>[] = [
    { key: 'employee', label: 'Employee', value: (r) => r.employee?.fullName ?? null },
    { key: 'supervisor', label: 'Supervisor', value: (r) => r.supervisor?.fullName ?? null },
    { key: 'eligible', label: 'Supervisor eligibility' },
    { key: 'startedOn', label: 'Started' },
    { key: 'actions', label: 'Actions' },
  ];
  protected readonly rows = signal<readonly ReportingLineResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<unknown>(null);

  protected readonly form = new FormGroup({
    employee: new FormControl<EmployeeSummary | null>(null, Validators.required),
    supervisor: new FormControl<EmployeeSummary | null>(null, Validators.required),
    startedOn: new FormControl('2026-12-23', { nonNullable: true, validators: [Validators.required] }),
    reason: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .listReportingLines()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.rows.set(list);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(err);
          this.loading.set(false);
        },
      });
  }

  protected assign(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    if (!v.employee || !v.supervisor) return;
    this.saving.set(true);
    this.api
      .assignReportingLine({
        employeeId: v.employee.id,
        supervisorEmployeeId: v.supervisor.id,
        startedOn: v.startedOn.trim(),
        reason: v.reason.trim(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.form.reset({ employee: null, supervisor: null, startedOn: v.startedOn, reason: '' });
          this.snackBar.open('Reporting line updated.', 'Close', { duration: 3000 });
          this.load();
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.snackBar.open(err instanceof ApiError ? err.message : 'Failed to assign line.', 'Close');
        },
      });
  }

  protected endLine(line: ReportingLineResponse): void {
    this.dialogs
      .askReason({
        heading: `End reporting line for ${line.employee.fullName}?`,
        message: 'Pending items will route to HR until a new supervisor is assigned.',
        action: 'End reporting line',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((reason) => {
        if (!reason) return;
        this.api
          .endReportingLine(line.id, { endedOn: line.startedOn, reason })
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: () => {
              this.snackBar.open('Reporting line ended.', 'Close', { duration: 3000 });
              this.load();
            },
            error: (err: unknown) =>
              this.snackBar.open(err instanceof ApiError ? err.message : 'Could not end line.', 'Close'),
          });
      });
  }
}
