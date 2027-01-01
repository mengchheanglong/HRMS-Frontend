import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute } from '@angular/router';
import { SessionStore } from '../../../core/services/session.store';
import { Dialogs } from '../../../shared/components/dialogs';
import { EmployeePickerComponent } from '../../../shared/components/employee-picker.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { FormFieldErrorsComponent } from '../../../shared/components/form-field-errors.component';
import { Breadcrumb, PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError, EmployeeSummary } from '../../../shared/models/api.model';
import { applyServerErrors } from '../../../shared/utils/forms';
import { TemporaryPasswordDialog } from '../components/temporary-password.dialog';
import { RoleResponse, UserResponse } from '../models/user-admin.model';
import { UserAdminApi } from '../services/user-admin.api';

@Component({
  selector: 'hrms-user-detail-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    EmployeePickerComponent,
    ErrorStateComponent,
    FormFieldErrorsComponent,
    PageHeaderComponent,
    StatusChipComponent,
  ],
  template: `
    <hrms-page-header [heading]="user()?.username ?? 'User account'" [breadcrumbs]="breadcrumbs">
      @if (user(); as u) {
        <hrms-status-chip [status]="u.status" />
        @if (!isSelf()) {
          <button matButton="outlined" type="button" (click)="resetPassword()">Reset password</button>
          @if (u.status === 'ACTIVE') {
            <button matButton="outlined" type="button" (click)="deactivate()">Deactivate</button>
          } @else {
            <button matButton="filled" type="button" (click)="activate()">Activate</button>
          }
        }
      }
    </hrms-page-header>

    @if (loading()) {
      <p aria-busy="true">Loading account...</p>
    } @else if (error(); as err) {
      <hrms-error-state [error]="err" (retry)="load()" />
    } @else if (user(); as u) {
      <div class="sections">
        <mat-card appearance="outlined">
          <mat-card-header><mat-card-title>Account details</mat-card-title></mat-card-header>
          <mat-card-content>
            <form [formGroup]="form" (ngSubmit)="saveDetails()" class="hrms-form" novalidate>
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
              @if (!isSelf()) {
                <div class="hrms-form-wide">
                  <hrms-employee-picker label="Linked employee" formControlName="employee" />
                </div>
              }
              <div class="hrms-form-wide hrms-actions">
                <button matButton="filled" type="submit" [disabled]="saving()">Save details</button>
              </div>
            </form>
          </mat-card-content>
        </mat-card>

        @if (!isSelf()) {
          <mat-card appearance="outlined">
            <mat-card-header><mat-card-title>Roles</mat-card-title></mat-card-header>
            <mat-card-content>
              <div class="roles-list">
                @for (role of roles(); track role.code) {
                  <mat-checkbox
                    [checked]="selectedRoles().has(role.code)"
                    [disabled]="isAddOnDisabled(role.code)"
                    (change)="toggleRole(role.code, $event.checked)"
                  >
                    <strong>{{ role.name }}</strong> — {{ role.description }}
                  </mat-checkbox>
                }
              </div>
              <div class="hrms-actions">
                <button matButton="filled" type="button" (click)="saveRoles()" [disabled]="saving()">
                  Save roles
                </button>
              </div>
            </mat-card-content>
          </mat-card>
        }
      </div>
    }
  `,
  styles: `
    .sections {
      display: grid;
      gap: var(--hrms-space-6);
    }
    .roles-list {
      display: grid;
      gap: var(--hrms-space-2);
      margin-bottom: var(--hrms-space-4);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserDetailPage implements OnInit {
  private readonly api = inject(UserAdminApi);
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(SessionStore);
  private readonly dialogs = inject(Dialogs);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly breadcrumbs: readonly Breadcrumb[] = [
    { label: 'User accounts', path: '/admin/users' },
  ];
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<unknown>(null);
  protected readonly user = signal<UserResponse | null>(null);
  protected readonly roles = signal<readonly RoleResponse[]>([]);
  protected readonly selectedRoles = signal<ReadonlySet<string>>(new Set());
  protected readonly isSelf = computed(() => this.user()?.id === this.session.user()?.id);

  protected readonly form = new FormGroup({
    username: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    employee: new FormControl<EmployeeSummary | null>(null),
  });

  private static readonly HR_ADD_ONS = new Set(['HR_CONTRACT', 'HR_RESTRICTED', 'HR_SETUP']);
  private userId = '';

  ngOnInit(): void {
    this.userId = this.route.snapshot.paramMap.get('id') ?? '';
    this.api
      .listRoles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (list) => this.roles.set(list) });
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .get(this.userId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (u) => {
          this.applyUser(u);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(err);
          this.loading.set(false);
        },
      });
  }

  protected isAddOnDisabled(code: string): boolean {
    return UserDetailPage.HR_ADD_ONS.has(code) && !this.selectedRoles().has('HR_OFFICER');
  }

  protected toggleRole(code: string, checked: boolean): void {
    const next = new Set(this.selectedRoles());
    if (checked) {
      next.add(code);
    } else {
      next.delete(code);
      if (code === 'HR_OFFICER') {
        for (const addon of UserDetailPage.HR_ADD_ONS) {
          next.delete(addon);
        }
      }
    }
    this.selectedRoles.set(next);
  }

  protected saveDetails(): void {
    const u = this.user();
    if (!u || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const val = this.form.getRawValue();
    this.api
      .update(u.id, {
        username: val.username.trim(),
        email: val.email.trim(),
        employeeId: this.isSelf() ? (u.employee?.id ?? null) : (val.employee?.id ?? null),
        version: u.version,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.applyUser(updated);
          this.saving.set(false);
          this.snackBar.open('Account updated.', 'Close', { duration: 3000 });
        },
        error: (err: unknown) => {
          this.saving.set(false);
          if (err instanceof ApiError) {
            applyServerErrors(this.form, err);
            this.snackBar.open(err.message, 'Close', { duration: 4000 });
          }
        },
      });
  }

  protected saveRoles(): void {
    const u = this.user();
    if (!u || this.selectedRoles().size === 0) {
      return;
    }
    this.saving.set(true);
    this.api
      .updateRoles(u.id, [...this.selectedRoles()])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.applyUser(updated);
          this.saving.set(false);
          this.snackBar.open('Roles updated.', 'Close', { duration: 3000 });
        },
        error: (err: unknown) => {
          this.saving.set(false);
          if (err instanceof ApiError) {
            this.snackBar.open(err.message, 'Close', { duration: 4000 });
          }
        },
      });
  }

  protected deactivate(): void {
    const u = this.user();
    if (!u) return;
    this.dialogs
      .confirm({
        heading: `Deactivate ${u.username}?`,
        message: 'Active sessions will end immediately and the user will not be able to sign in.',
        action: 'Deactivate account',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ok) => {
        if (!ok) return;
        this.api
          .deactivate(u.id)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: (updated) => {
              this.applyUser(updated);
              this.snackBar.open('Account deactivated.', 'Close', { duration: 3000 });
            },
            error: (err: unknown) => {
              if (err instanceof ApiError) this.snackBar.open(err.message, 'Close', { duration: 4000 });
            },
          });
      });
  }

  protected activate(): void {
    const u = this.user();
    if (!u) return;
    this.api
      .activate(u.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.applyUser(updated);
          this.snackBar.open('Account activated.', 'Close', { duration: 3000 });
        },
      });
  }

  protected resetPassword(): void {
    const u = this.user();
    if (!u) return;
    this.dialogs
      .confirm({
        heading: `Reset password for ${u.username}?`,
        message: 'All current sessions will be signed out and a one-time temporary password will be issued.',
        action: 'Reset password',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ok) => {
        if (!ok) return;
        this.api
          .resetPassword(u.id)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: (res) => {
              this.applyUser(res.user);
              this.dialog.open(TemporaryPasswordDialog, {
                data: { username: res.user.username, temporaryPassword: res.temporaryPassword },
                disableClose: true,
              });
            },
          });
      });
  }

  private applyUser(u: UserResponse): void {
    this.user.set(u);
    this.selectedRoles.set(new Set(u.roles));
    this.form.reset({
      username: u.username,
      email: u.email,
      employee: u.employee,
    });
  }
}
