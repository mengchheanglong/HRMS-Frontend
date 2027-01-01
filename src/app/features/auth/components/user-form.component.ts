import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { EmployeePickerComponent } from '../../../shared/components/employee-picker.component';
import { FormFieldErrorsComponent } from '../../../shared/components/form-field-errors.component';
import { ApiError, EmployeeSummary } from '../../../shared/models/api.model';
import { UserResponse } from '../models/user-admin.model';

export function userProfileForm() {
  return new FormGroup({
    username: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/[A-Za-z0-9._-]{3,60}/)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(160)],
    }),
    employee: new FormControl<EmployeeSummary | null>(null),
    unlinkEmployee: new FormControl(false, { nonNullable: true }),
    employeeId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(/[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}/)],
    }),
  });
}

export type UserProfileForm = ReturnType<typeof userProfileForm>;

export function profileRequest(form: UserProfileForm, linkedEmployeeId: string | null = null) {
  const { username, email, employee, employeeId, unlinkEmployee } = form.getRawValue();
  return {
    username,
    email,
    employeeId: employeeId || employee?.id || (unlinkEmployee ? null : linkedEmployeeId),
  };
}

export function resetProfile(form: UserProfileForm, user: UserResponse): void {
  form.reset({
    username: user.username,
    email: user.email,
    employee: user.employee,
    unlinkEmployee: false,
    employeeId: '',
  });
}

export function profileErrors(form: UserProfileForm, error: ApiError): string[] {
  const remaining: string[] = [];
  for (const field of error.fieldErrors) {
    const name =
      field.field === 'employeeId' && !form.controls.employeeId.value ? 'employee' : field.field;
    const control = name ? form.get(name) : null;
    if (control) {
      control.setErrors({ ...control.errors, server: field.message });
      control.markAsTouched();
    } else {
      remaining.push(field.message);
    }
  }
  return remaining;
}

@Component({
  selector: 'hrms-user-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    EmployeePickerComponent,
    FormFieldErrorsComponent,
  ],
  templateUrl: './user-form.component.html',
  styleUrl: './user-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserFormComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  readonly form = input.required<UserProfileForm>();
  readonly canChangeEmployee = input(true);
  readonly linkedEmployee = input<EmployeeSummary | null>(null);

  protected clearEmployee(): void {
    const { employee, employeeId, unlinkEmployee } = this.form().controls;
    employee.setValue(null);
    employeeId.setValue('');
    unlinkEmployee.setValue(true);
    this.form().markAsDirty();
  }

  ngOnInit(): void {
    const { employee, employeeId } = this.form().controls;
    employee.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      if (value) {
        employeeId.setValue('');
      }
    });
  }

  protected clearPickedEmployee(): void {
    this.form().controls.employee.setValue(null);
  }
}
