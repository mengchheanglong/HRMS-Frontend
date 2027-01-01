import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { finalize, switchMap, tap } from 'rxjs';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes.guard';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError } from '../../../shared/models/api.model';
import { showErrors } from '../../../shared/utils/forms';
import { RolePickerComponent } from '../components/role-picker.component';
import { showTemporaryPassword } from '../components/temporary-password-dialog.component';
import {
  profileErrors,
  profileRequest,
  UserFormComponent,
  userProfileForm,
} from '../components/user-form.component';
import { RoleResponse } from '../models/user-admin.model';
import { UserAdminApi } from '../services/user-admin.api';
import { userAdminError } from '../services/user-admin-errors';

@Component({
  selector: 'hrms-user-form-page',
  imports: [
    MatButtonModule,
    RouterLink,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    UserFormComponent,
    RolePickerComponent,
  ],
  templateUrl: './user-form.page.html',
  styleUrl: './user-admin.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserFormPage implements HasUnsavedChanges {
  private readonly api = inject(UserAdminApi);
  private readonly dialog = inject(MatDialog);
  private readonly messages = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly profile = userProfileForm();
  protected readonly selectedRoles = new FormControl<string[]>([], {
    nonNullable: true,
    validators: [Validators.required],
  });
  protected readonly roles = signal<RoleResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly loadError = signal<unknown>(null);
  protected readonly failure = signal('');

  constructor() {
    this.loadRoles();
  }

  hasUnsavedChanges(): boolean {
    return this.busy() || this.profile.dirty || this.selectedRoles.dirty;
  }

  protected loadRoles(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.api
      .roles()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (roles) => this.roles.set(roles),
        error: (error: unknown) => this.loadError.set(error),
      });
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.busy()) return;
    this.failure.set('');
    if (this.profile.invalid || this.selectedRoles.invalid) {
      this.selectedRoles.markAsTouched();
      showErrors(this.profile, this.host.nativeElement);
      return;
    }
    this.busy.set(true);
    this.api
      .create({ ...profileRequest(this.profile), roles: this.selectedRoles.value })
      .pipe(
        tap(() => {
          this.profile.markAsPristine();
          this.selectedRoles.markAsPristine();
          this.messages.open('User account created.', 'Close', { duration: 5000 });
        }),
        switchMap(({ user, temporaryPassword }) =>
          showTemporaryPassword(this.dialog, temporaryPassword).pipe(
            tap(() => {
              this.busy.set(false);
              void this.router.navigate(['/admin/users', user.id]);
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({ error: (error: unknown) => this.showFailure(error) });
  }

  private showFailure(error: unknown): void {
    if (error instanceof ApiError && error.fieldErrors.length) {
      const messages = profileErrors(this.profile, error);
      const roleError = error.fieldErrors.find(
        ({ field }) => field === 'roles' || field?.startsWith('roles['),
      );
      if (roleError) {
        this.selectedRoles.setErrors({ server: roleError.message });
        this.selectedRoles.markAsTouched();
      }
      showErrors(this.profile, this.host.nativeElement);
      this.failure.set(roleError ? '' : messages.join(' '));
    } else {
      this.failure.set(userAdminError(error));
    }
  }
}
