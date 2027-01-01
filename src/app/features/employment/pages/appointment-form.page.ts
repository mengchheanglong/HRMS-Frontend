import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { EmployeePickerComponent } from '../../../shared/components/employee-picker.component';
import {
  DepartmentSelectComponent,
  PositionSelectComponent,
} from '../../../shared/components/option-select.components';
import { Breadcrumb, PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError, EmployeeSummary } from '../../../shared/models/api.model';
import { EmploymentApi } from '../services/employment.api';

@Component({
  selector: 'hrms-appointment-form-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    DepartmentSelectComponent,
    EmployeePickerComponent,
    PageHeaderComponent,
    PositionSelectComponent,
  ],
  template: `
    <hrms-page-header heading="Plan an appointment" [breadcrumbs]="breadcrumbs" />

    <form [formGroup]="form" (ngSubmit)="submit()" class="hrms-form" novalidate>
      <hrms-employee-picker label="Employee" formControlName="employee" />
      <mat-form-field appearance="outline">
        <mat-label>Appointment type</mat-label>
        <mat-select formControlName="appointmentType" required>
          <mat-option value="FULL_TIME">Full time</mat-option>
          <mat-option value="PART_TIME">Part time</mat-option>
          <mat-option value="TEMPORARY">Temporary</mat-option>
        </mat-select>
      </mat-form-field>
      <hrms-position-select label="Position" formControlName="positionId" />
      <hrms-department-select label="Unit (optional)" formControlName="departmentId" />
      <mat-form-field appearance="outline">
        <mat-label>Start date (YYYY-MM-DD)</mat-label>
        <input matInput formControlName="startDate" required />
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>End date (optional, YYYY-MM-DD)</mat-label>
        <input matInput formControlName="endDate" />
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Probation end date (optional, YYYY-MM-DD)</mat-label>
        <input matInput formControlName="probationEndDate" />
      </mat-form-field>
      <mat-form-field appearance="outline" class="hrms-form-wide">
        <mat-label>Reason (optional)</mat-label>
        <input matInput formControlName="reason" />
      </mat-form-field>
      <div class="hrms-form-wide hrms-actions">
        <button matButton="filled" type="submit" [disabled]="saving()">Save planned appointment</button>
        <a matButton="outlined" routerLink="/appointments">Cancel</a>
      </div>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppointmentFormPage {
  private readonly api = inject(EmploymentApi);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly breadcrumbs: readonly Breadcrumb[] = [
    { label: 'Appointments', path: '/appointments' },
  ];
  protected readonly saving = signal(false);

  protected readonly form = new FormGroup({
    employee: new FormControl<EmployeeSummary | null>(null, Validators.required),
    appointmentType: new FormControl('FULL_TIME', { nonNullable: true, validators: [Validators.required] }),
    positionId: new FormControl<string | null>(null, Validators.required),
    departmentId: new FormControl<string | null>(null),
    startDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    endDate: new FormControl('', { nonNullable: true }),
    probationEndDate: new FormControl('', { nonNullable: true }),
    reason: new FormControl('', { nonNullable: true }),
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    if (!v.employee || !v.positionId) return;
    this.saving.set(true);
    this.api
      .create({
        employeeId: v.employee.id,
        appointmentType: v.appointmentType,
        positionId: v.positionId,
        departmentId: v.departmentId,
        startDate: v.startDate.trim(),
        endDate: v.endDate.trim() || null,
        probationEndDate: v.probationEndDate.trim() || null,
        reason: v.reason.trim() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.saving.set(false);
          this.snackBar.open('Appointment planned.', 'Close', { duration: 3000 });
          void this.router.navigate(['/appointments', created.id]);
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.snackBar.open(err instanceof ApiError ? err.message : 'Save failed.', 'Close');
        },
      });
  }
}
