import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute } from '@angular/router';
import { catchError, defer, EMPTY, finalize, map, Observable, of, switchMap } from 'rxjs';
import { Permissions } from '../../../core/config/permissions';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes.guard';
import { AuthService } from '../../../core/services/auth.service';
import { SessionStore } from '../../../core/services/session.store';
import { Dialogs, DialogText } from '../../../shared/components/dialogs';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { CanDirective } from '../../../shared/directives/can.directive';
import { ApiError } from '../../../shared/models/api.model';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { showErrors } from '../../../shared/utils/forms';
import { codeLabel } from '../../../shared/utils/labels';
import { RolePickerComponent } from '../components/role-picker.component';
import { showTemporaryPassword } from '../components/temporary-password-dialog.component';
import {
  profileErrors,
  profileRequest,
  resetProfile,
  UserFormComponent,
  userProfileForm,
} from '../components/user-form.component';
import { UserResponse } from '../models/user-admin.model';
import { UserAdminApi } from '../services/user-admin.api';
import { userAdminError } from '../services/user-admin-errors';

@Component({
  selector: 'hrms-user-detail-page',
  imports: [
    MatButtonModule,
    PageHeaderComponent,
    ErrorStateComponent,
    StatusChipComponent,
    UserFormComponent,
    RolePickerComponent,
    CanDirective,
    HrmsDateTimePipe,
  ],
  templateUrl: './user-detail.page.html',
  styleUrl: './user-admin.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserDetailPage implements HasUnsavedChanges {
  private readonly api = inject(UserAdminApi);
  private readonly session = inject(SessionStore);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  private readonly dialogs = inject(Dialogs);
  private readonly messages = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly id = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('id') ?? '')),
    {
      initialValue: this.route.snapshot.paramMap.get('id') ?? '',
    },
  );
  private readonly loadCount = signal(0);
  private readonly roleLoadCount = signal(0);

  protected readonly user = signal<UserResponse | null>(null);
  protected readonly profile = userProfileForm();
  protected readonly selectedRoles = new FormControl<string[]>([], {
    nonNullable: true,
  });
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly loadError = signal<unknown>(null);
  protected readonly actionError = signal('');
  protected readonly stale = signal(false);
  protected readonly ownAccount = computed(() => this.id() === this.session.user()?.id);
  protected readonly Permissions = Permissions;
  protected readonly roleNames = computed(() => this.user()?.roles.map(codeLabel).join(', ') ?? '');
  protected readonly roleError = signal<unknown>(null);
  protected readonly roles = toSignal(
    toObservable(
      computed(() => ({
        allowed: !this.ownAccount() && this.session.hasAny([Permissions.ROLE_ASSIGN]),
        retry: this.roleLoadCount(),
      })),
    ).pipe(
      switchMap(({ allowed }) => {
        this.roleError.set(null);
        return allowed
          ? this.api.roles().pipe(
              catchError((error: unknown) => {
                this.roleError.set(error);
                return of([]);
              }),
            )
          : of([]);
      }),
    ),
    { initialValue: null },
  );

  constructor() {
    toObservable(computed(() => ({ id: this.id(), count: this.loadCount() })))
      .pipe(
        switchMap(({ id }) => {
          this.loading.set(true);
          this.loadError.set(null);
          return this.api.get(id).pipe(
            catchError((error: unknown) => {
              this.loadError.set(error);
              return EMPTY;
            }),
            finalize(() => this.loading.set(false)),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((user) => {
        this.user.set(user);
        resetProfile(this.profile, user);
        this.selectedRoles.reset(user.roles);
        this.stale.set(false);
        this.actionError.set('');
      });
  }

  hasUnsavedChanges(): boolean {
    return this.busy() || this.profile.dirty || this.selectedRoles.dirty;
  }

  protected reload(): void {
    this.loadCount.update((count) => count + 1);
  }

  protected reloadRoles(): void {
    this.roleLoadCount.update((count) => count + 1);
  }

  protected saveProfile(event: Event, user: UserResponse): void {
    event.preventDefault();
    if (this.profile.invalid) {
      showErrors(this.profile, this.host.nativeElement);
      return;
    }
    this.run(
      () =>
        this.api.update(user.id, {
          ...profileRequest(this.profile, user.employee?.id),
          version: user.version,
        }),
      (updated) => {
        this.user.set(updated);
        resetProfile(this.profile, updated);
        if (!this.selectedRoles.dirty) {
          this.selectedRoles.reset(updated.roles);
        }
        this.notify('Account details saved.');
      },
      (error) => {
        if (error instanceof ApiError && error.fieldErrors.length) {
          this.actionError.set(profileErrors(this.profile, error).join(' '));
          showErrors(this.profile, this.host.nativeElement);
        } else {
          this.handleFailure(error);
        }
      },
    );
  }

  protected saveRoles(event: Event, id: string): void {
    event.preventDefault();
    if (this.selectedRoles.invalid) {
      this.selectedRoles.markAsTouched();
      this.host.nativeElement.querySelector<HTMLElement>('mat-select.ng-invalid')?.focus();
      return;
    }
    this.run(
      () => this.api.replaceRoles(id, { roles: this.selectedRoles.value }),
      (updated) => {
        this.setActionResult(updated);
        this.selectedRoles.reset(updated.roles);
        this.notify('Roles saved.');
      },
      (error) => {
        if (error instanceof ApiError && error.fieldErrors.some(({ field }) => field === 'roles')) {
          this.selectedRoles.setErrors({ server: error.fieldErrors[0]?.message ?? error.message });
          this.selectedRoles.markAsTouched();
        } else {
          this.handleFailure(error);
        }
      },
    );
  }

  protected activate(user: UserResponse): void {
    this.run(
      () => this.api.activate(user.id),
      (updated) => {
        this.setActionResult(updated);
        this.notify('Account activated.');
      },
    );
  }

  protected deactivate(user: UserResponse): void {
    this.run(
      () =>
        this.confirm(
          {
            heading: 'Deactivate account?',
            message:
              'This user will be signed out on all devices and lose access until the account is activated.',
            action: 'Deactivate account',
          },
          () => this.api.deactivate(user.id),
        ),
      (updated) => {
        this.setActionResult(updated);
        this.notify('Account deactivated.');
      },
    );
  }

  protected resetPassword(user: UserResponse): void {
    this.run(
      () =>
        this.confirm(
          {
            heading: 'Reset password?',
            message:
              'The current password will stop working and this user will be signed out on all devices.',
            action: 'Reset password',
          },
          () => this.api.resetPassword(user.id),
        ).pipe(
          switchMap(({ user, temporaryPassword }) =>
            showTemporaryPassword(this.dialog, temporaryPassword).pipe(map(() => user)),
          ),
        ),
      (updated) => {
        this.setActionResult(updated);
        this.notify('Password reset.');
        if (this.ownAccount()) {
          this.profile.markAsPristine();
          this.selectedRoles.markAsPristine();
          this.busy.set(false);
          this.auth.signOut();
        }
      },
    );
  }

  private confirm<T>(text: DialogText, request: () => Observable<T>): Observable<T> {
    return this.dialogs
      .confirm(text)
      .pipe(switchMap((confirmed) => (confirmed ? request() : EMPTY)));
  }

  private run<T>(
    request: () => Observable<T>,
    onSuccess: (value: T) => void,
    onFailure: (error: unknown) => void = (error) => this.handleFailure(error),
  ): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.actionError.set('');
    defer(request)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({ next: onSuccess, error: onFailure });
  }

  private setActionResult(updated: UserResponse): void {
    const previous = this.user();
    if (!this.profile.dirty) {
      this.user.set(updated);
      resetProfile(this.profile, updated);
      return;
    }

    // A status or password change advances the version. Adopt it only if the original edit fields still match.
    const profileChanged =
      previous &&
      (updated.username !== previous.username ||
        updated.email !== previous.email ||
        updated.employee?.id !== previous.employee?.id);
    this.user.set(
      profileChanged
        ? {
            ...updated,
            username: previous.username,
            email: previous.email,
            employee: previous.employee,
            version: previous.version,
          }
        : updated,
    );
  }

  private handleFailure(error: unknown): void {
    this.actionError.set(userAdminError(error));
    if (error instanceof ApiError && error.code === 'STALE_VERSION') {
      this.stale.set(true);
    }
    if (error instanceof ApiError && error.code === 'INVALID_STATE') {
      this.api
        .get(this.id())
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (updated) => this.setActionResult(updated),
          error: () => undefined,
        });
    }
  }

  private notify(message: string): void {
    this.messages.open(message, 'Close', { duration: 5000 });
  }
}
