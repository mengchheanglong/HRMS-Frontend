import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';

export interface TemporaryPasswordData {
  username: string;
  temporaryPassword: string;
}

/** Displays a temporary password once and warns that it cannot be shown again. */
@Component({
  selector: 'hrms-temporary-password-dialog',
  imports: [MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Temporary password for {{ data.username }}</h2>
    <mat-dialog-content>
      <p>Copy this password now. It cannot be shown again after you close this dialog.</p>
      <p class="pwd" tabindex="0">{{ data.temporaryPassword }}</p>
      @if (copied()) {
        <p class="copied" role="status">Copied to clipboard.</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton="outlined" type="button" (click)="copy()">Copy password</button>
      <button matButton="filled" type="button" mat-dialog-close>Close</button>
    </mat-dialog-actions>
  `,
  styles: `
    .pwd {
      padding: var(--hrms-space-3);
      border-radius: 0.5rem;
      background: var(--mat-sys-surface-container-high);
      font-family: monospace;
      font-size: 1.05rem;
      word-break: break-all;
    }
    .copied {
      color: var(--hrms-success);
      font: var(--mat-sys-body-small);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemporaryPasswordDialog {
  protected readonly data = inject<TemporaryPasswordData>(MAT_DIALOG_DATA);
  protected readonly copied = signal(false);

  protected async copy(): Promise<void> {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(this.data.temporaryPassword);
      this.copied.set(true);
    }
  }
}
