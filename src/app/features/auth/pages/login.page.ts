import { environment } from '../../../../environments/environment';
import { SessionStore } from '../../../core/services/session.store';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { FormFieldErrorsComponent } from '../../../shared/components/form-field-errors.component';
import { ApiError } from '../../../shared/models/api.model';
import { showErrors } from '../../../shared/utils/forms';
import { safePath } from '../../../shared/utils/safe-path';

@Component({
  selector: 'hrms-login-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    FormFieldErrorsComponent,
  ],
  templateUrl: './login.page.html',
  styleUrl: './auth-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  private readonly session = inject(SessionStore);
  protected readonly demo = environment.demo;
  protected openDemo(): void {
    if (!this.demo || this.busy()) return;
    this.session.setUser(this.demo.user);
    void this.router.navigateByUrl('/home');
  }

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Set by the guards. Only paths inside the app are followed. */
  readonly returnUrl = input<string>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });
  protected readonly visible = signal(false);
  protected readonly busy = signal(false);
  protected readonly failure = signal('');

  protected submit(): void {
    if (this.busy()) {
      return;
    }
    this.failure.set('');
    if (this.form.invalid) {
      showErrors(this.form, this.host.nativeElement);
      return;
    }
    const { username, password } = this.form.getRawValue();
    this.busy.set(true);
    this.auth
      .signIn(username, password)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl(safePath(this.returnUrl()) ?? '/home'),
        error: (error: unknown) => {
          this.visible.set(false);
          this.form.controls.password.reset();
          this.failure.set(message(error));
        },
      });
  }
}

function message(error: unknown): string {
  const code = error instanceof ApiError ? error.code : null;
  switch (code) {
    case 'INVALID_CREDENTIALS':
      return 'The username or password is incorrect, or the account is locked. After 5 failed attempts an account is locked for 15 minutes.';
    case 'RATE_LIMITED':
      return 'Too many attempts. Try again in a minute.';
    default:
      return error instanceof ApiError ? error.message : 'Something went wrong. Try again later.';
  }
}
