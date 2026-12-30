import { Clipboard } from '@angular/cdk/clipboard';
import { ChangeDetectionStrategy, Component, inject, signal, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { map } from 'rxjs';

@Component({
  selector: 'hrms-temporary-password-dialog',
  imports: [MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Temporary password</h2>
    <mat-dialog-content>
      <p>Copy the password before closing. You can only see it once.</p>
      <code>{{ password() }}</code>
      <p aria-live="polite">{{ message() }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton type="button" (click)="copy()">Copy password</button>
      <button matButton="filled" type="button" mat-dialog-close>Done</button>
    </mat-dialog-actions>
  `,
  styles: `
    code {
      overflow-wrap: anywhere;
      user-select: all;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemporaryPasswordDialogComponent {
  private readonly clipboard = inject(Clipboard);
  protected readonly password = inject<WritableSignal<string>>(MAT_DIALOG_DATA);
  protected readonly message = signal('');

  constructor() {
    inject(MatDialogRef)
      .beforeClosed()
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.password.set(''));
  }

  protected copy(): void {
    this.message.set(
      this.clipboard.copy(this.password())
        ? 'Password copied.'
        : 'Select and copy the password manually.',
    );
  }
}

export function showTemporaryPassword(dialog: MatDialog, password: string) {
  return dialog
    .open(TemporaryPasswordDialogComponent, {
      data: signal(password),
      maxWidth: '32rem',
    })
    .afterClosed()
    .pipe(map(() => undefined));
}
