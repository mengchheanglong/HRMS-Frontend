import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../../core/services/auth.service';

/** Shown while the linked employee is not active. It gives no status, date or reason. */
@Component({
  selector: 'hrms-access-ended-page',
  imports: [MatButtonModule],
  template: `
    <h1>HRMS is not available for this account</h1>
    <p class="note">Ask HR if you think this is a mistake.</p>
    <button matButton="filled" type="button" (click)="auth.signOut()">Sign out</button>
  `,
  styles: `
    h1 {
      margin: 0;
      font: var(--mat-sys-headline-small);
    }
    .note {
      margin: var(--hrms-space-4) 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccessEndedPage {
  protected readonly auth = inject(AuthService);
}
