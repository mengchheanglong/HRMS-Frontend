import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { SessionStore } from '../../../core/services/session.store';
import { FormFieldErrorsComponent } from '../../../shared/components/form-field-errors.component';
import { ApiError } from '../../../shared/models/api.model';
import { applyServerErrors, sameValue, showErrors } from '../../../shared/utils/forms';

@Component({
  selector: 'hrms-change-password-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    FormFieldErrorsComponent,
  ],
  templateUrl: './change-password.page.html',
  styleUrl: './auth-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangePasswordPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly messages = inject(MatSnackBar);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly session = inject(SessionStore);
  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(64)]],
      repeatPassword: ['', Validators.required],
    },
    { validators: sameValue('newPassword', 'repeatPassword') },
  );
  protected readonly busy = signal(false);
  protected readonly failure = signal('');

  protected submit(): void {
    if (this.busy()) {
      return;
    }
    this.failure.set('');
    if (this.form.invalid) {
      showErrors(this.form, this.host.nativeElement);
      if (this.form.hasError('mismatch')) {
        this.failure.set('The new password and the repeated password are different.');
      }
      return;
    }
    const { currentPassword, newPassword } = this.form.getRawValue();
    this.busy.set(true);
    this.auth
      .changePassword(currentPassword, newPassword)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: () => {
          this.messages.open('Password changed. Other devices are signed out.', 'Close', {
            duration: 6000,
          });
          void this.router.navigateByUrl('/home');
        },
        error: (error: unknown) => {
          this.failure.set(
            error instanceof ApiError
              ? applyServerErrors(this.form, error).join(' ')
              : 'Something went wrong. Try again later.',
          );
        },
      });
  }

  protected signOut(): void {
    this.auth.signOut();
  }
}
