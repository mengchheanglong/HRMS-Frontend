import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** A narrow page for sign-in and password change. */
@Component({
  selector: 'hrms-auth-layout',
  imports: [RouterOutlet],
  template: `
    <main>
      <p class="brand">KIT HRMS</p>
      <router-outlet />
    </main>
  `,
  styles: `
    main {
      max-width: 26rem;
      margin: 0 auto;
      padding: var(--hrms-space-8) var(--hrms-space-4);
    }
    .brand {
      margin: 0 0 var(--hrms-space-6);
      font: var(--mat-sys-title-medium);
      color: var(--mat-sys-primary);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayout {}
