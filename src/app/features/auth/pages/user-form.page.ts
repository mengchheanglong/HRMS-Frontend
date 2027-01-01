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
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { EmployeePickerComponent } from '../../../shared/components/employee-picker.component';
import { FormFieldErrorsComponent } from '../../../shared/components/form-field-errors.component';
import { Breadcrumb, PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError, EmployeeSummary } from '../../../shared/models/api.model';
import { applyServerErrors } from '../../../shared/utils/forms';
import { TemporaryPasswordDialog } from '../components/temporary-password.dialog';
import { RoleResponse } from '../models/user-admin.model';
import { UserAdminApi } from '../services/user-admin.api';

@Component({
  selector: 'hrms-user-form-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    EmployeePickerComponent,
    FormFieldErrorsComponent,
    PageHeaderComponent,
  ],
  template: `
    <hrms-page-header heading="Create user account" [breadcrumbs]="breadcrumbs" />

    <form [formGroup]="form" (ngSubmit)="submit()" class="hrms-form" novalidate>
      <mat-form-field appearance="outline">
        <mat-label>Username</mat-label>
        <input matInput formControlName="username" required />
        <mat-error><hrms-form-field-errors [control]="form.controls.username" /></mat-error>
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Email</mat-label>
        <input matInput type="email" formControlName="email" required />
        <mat-error><hrms-form-field-errors [control]="form.controls.email" /></mat-error>
      </mat-form-field>

      <div class="hrms-form-wide">
        <hrms-employee-picker label="Linked employee (optional)" formControlName="employee" />
      </div>

      <fieldset class="hrms-form-wide roles-box">
        <legend>Roles (select at least one)</legend>
        @for (role of roles(); track role.code) {
          <mat-checkbox
            [checked]="selectedRoles().has(role.code)"
            [disabled]="isAddOnDisabled(role.code)"
            (change)="toggleRole(role.code, $event.checked)"
          >
            <strong>{{ role.name }}</strong> — {{ role.description }}
          </mat-checkbox>
        }
      </fieldset>

      @if (submitError(); as err) {
        <p class="hrms-form-wide error" role="alert">{{ err }}</p>
      }

      <div class="hrms-form-wide hrms-actions">
        <button matButton="filled" type="submit" [disabled]="saving()">
          {{ saving() ? 'Creating account' : 'Create account' }}
        </button>
        <a matButton="outlined" routerLink="/admin/users">Cancel</a>
      </div>
    </form>
  `,
  styles: `
    .roles-box {
      display: grid;
      gap: var(--hrms-space-2);
      padding: var(--hrms-space-4);
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 0.5rem;
    }
    .error {
      color: var(--hrms-danger);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserFormPage implements OnInit {
  private readonly api = inject(UserAdminApi);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly breadcrumbs: readonly Breadcrumb[] = [
    { label: 'User accounts', path: '/admin/users' },
  ];
  protected readonly roles = signal<readonly RoleResponse[]>([]);
  protected readonly selectedRoles = signal<ReadonlySet<string>>(new Set(['EMPLOYEE']));
  protected readonly saving = signal(false);
  protected readonly submitError = signal<string | null>(null);

  protected readonly form = new FormGroup({
    username: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[A-Za-z0-9._-]{3,60}$/)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    employee: new FormControl<EmployeeSummary | null>(null),
  });

  private static readonly HR_ADD_ONS = new Set(['HR_CONTRACT', 'HR_RESTRICTED', 'HR_SETUP']);

  ngOnInit(): void {
    this.api
      .listRoles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (list) => this.roles.set(list) });
  }

  protected isAddOnDisabled(code: string): boolean {
    return UserFormPage.HR_ADD_ONS.has(code) && !this.selectedRoles().has('HR_OFFICER');
  }

  protected toggleRole(code: string, checked: boolean): void {
    const next = new Set(this.selectedRoles());
    if (checked) {
      next.add(code);
    } else {
      next.delete(code);
      if (code === 'HR_OFFICER') {
        for (const addon of UserFormPage.HR_ADD_ONS) {
          next.delete(addon);
        }
      }
    }
    this.selectedRoles.set(next);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.selectedRoles().size === 0) {
      this.submitError.set('Select at least one role.');
      return;
    }
    this.saving.set(true);
    this.submitError.set(null);
    const val = this.form.getRawValue();
    this.api
      .create({
        username: val.username.trim(),
        email: val.email.trim(),
        employeeId: val.employee?.id ?? null,
        roles: [...this.selectedRoles()],
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.saving.set(false);
          this.dialog
            .open(TemporaryPasswordDialog, {
              data: {
                username: created.user.username,
                temporaryPassword: created.temporaryPassword,
              },
              disableClose: true,
            })
            .afterClosed()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
              this.snackBar.open('Account created.', 'Close', { duration: 3000 });
              void this.router.navigate(['/admin/users', created.user.id]);
            });
        },
        error: (err: unknown) => {
          this.saving.set(false);
          if (err instanceof ApiError) {
            applyServerErrors(this.form, err);
            this.submitError.set(err.message);
          } else {
            this.submitError.set('Could not create the account.');
          }
        },
      });
  }
}
