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
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormFieldErrorsComponent } from '../../../shared/components/form-field-errors.component';
import { Breadcrumb, PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError } from '../../../shared/models/api.model';
import { applyServerErrors } from '../../../shared/utils/forms';
import { EmployeeResponse } from '../models/employee.model';
import { EmployeeApi } from '../services/employee.api';

@Component({
  selector: 'hrms-employee-form-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    FormFieldErrorsComponent,
    PageHeaderComponent,
  ],
  template: `
    <hrms-page-header [heading]="editing() ? 'Edit employee' : 'New employee draft'" [breadcrumbs]="breadcrumbs" />

    <form [formGroup]="form" (ngSubmit)="submit()" class="hrms-form" novalidate>
      <mat-form-field appearance="outline">
        <mat-label>Staff number</mat-label>
        <input matInput formControlName="staffNo" required />
        <mat-error><hrms-form-field-errors [control]="form.controls.staffNo" /></mat-error>
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Full name</mat-label>
        <input matInput formControlName="fullName" required />
        <mat-error><hrms-form-field-errors [control]="form.controls.fullName" /></mat-error>
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Work email (optional)</mat-label>
        <input matInput type="email" formControlName="workEmail" />
        <mat-error><hrms-form-field-errors [control]="form.controls.workEmail" /></mat-error>
      </mat-form-field>

      @if (editing()) {
        <div class="checkbox-cell">
          <mat-checkbox formControlName="academicScheduling">
            Include approved leave windows in academic scheduling (AMS)
          </mat-checkbox>
        </div>
      }

      @if (possibleDuplicate()) {
        <mat-form-field appearance="outline" class="hrms-form-wide">
          <mat-label>Duplicate confirmation reason (required)</mat-label>
          <input matInput formControlName="duplicateReason" required />
        </mat-form-field>
      }

      @if (submitError(); as err) {
        <p class="hrms-form-wide err" role="alert">{{ err }}</p>
      }

      <div class="hrms-form-wide hrms-actions">
        <button matButton="filled" type="submit" [disabled]="saving()">
          {{ editing() ? 'Save changes' : 'Create draft' }}
        </button>
        <a matButton="outlined" [routerLink]="editing() ? ['/employees', employeeId] : ['/employees']">
          Cancel
        </a>
      </div>
    </form>
  `,
  styles: `
    .checkbox-cell {
      display: flex;
      align-items: center;
    }
    .err {
      color: var(--hrms-danger);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeFormPage implements OnInit {
  private readonly api = inject(EmployeeApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly breadcrumbs: readonly Breadcrumb[] = [{ label: 'Employees', path: '/employees' }];
  protected readonly editing = signal(false);
  protected readonly saving = signal(false);
  protected readonly possibleDuplicate = signal(false);
  protected readonly submitError = signal<string | null>(null);
  protected employeeId = '';
  private existing: EmployeeResponse | null = null;

  protected readonly form = new FormGroup({
    staffNo: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    fullName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    workEmail: new FormControl('', { nonNullable: true, validators: [Validators.email] }),
    academicScheduling: new FormControl(false, { nonNullable: true }),
    duplicateReason: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.employeeId = id;
      this.editing.set(true);
      this.api
        .get(id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (emp) => {
            this.existing = emp;
            this.form.reset({
              staffNo: emp.staffNo,
              fullName: emp.fullName,
              workEmail: emp.workEmail ?? '',
              academicScheduling: emp.academicScheduling,
              duplicateReason: '',
            });
            if (emp.recordState === 'REGISTERED') {
              this.form.controls.staffNo.disable();
            }
          },
        });
    }
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.submitError.set(null);
    const v = this.form.getRawValue();
    const obs =
      this.editing() && this.existing
        ? this.api.update(this.employeeId, {
            fullName: v.fullName.trim(),
            workEmail: v.workEmail.trim() || null,
            staffNo: v.staffNo.trim(),
            academicScheduling: v.academicScheduling,
            duplicateReason: v.duplicateReason.trim() || null,
            version: this.existing.version,
          })
        : this.api.create({
            staffNo: v.staffNo.trim(),
            fullName: v.fullName.trim(),
            workEmail: v.workEmail.trim() || null,
            duplicateReason: v.duplicateReason.trim() || null,
          });

    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.snackBar.open(this.editing() ? 'Employee updated.' : 'Draft created.', 'Close', {
          duration: 3000,
        });
        void this.router.navigate(['/employees', saved.id]);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        if (err instanceof ApiError) {
          if (err.code === 'POSSIBLE_DUPLICATE') {
            this.possibleDuplicate.set(true);
          }
          applyServerErrors(this.form, err);
          this.submitError.set(err.message);
        } else {
          this.submitError.set('Could not save employee.');
        }
      },
    });
  }
}
