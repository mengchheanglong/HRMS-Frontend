import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink, RouterOutlet } from '@angular/router';

/** Career pages, open to visitors without an account. */
@Component({
  selector: 'hrms-public-layout',
  imports: [RouterOutlet, RouterLink, MatButtonModule],
  template: `
    <header>
      <a class="brand" routerLink="/careers">Careers at KIT</a>
      <a mat-button routerLink="/login">Staff sign in</a>
    </header>
    <main><router-outlet /></main>
  `,
  styles: `
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--hrms-space-3) var(--hrms-space-4);
      border-bottom: 1px solid var(--mat-sys-outline-variant);
    }
    .brand {
      font: var(--mat-sys-title-medium);
      text-decoration: none;
    }
    main {
      max-width: 64rem;
      margin: 0 auto;
      padding: var(--hrms-space-6) var(--hrms-space-4);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicLayout {}
