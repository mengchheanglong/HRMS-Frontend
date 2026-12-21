import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

/** No access, and page not found. The route data supplies the text. */
@Component({
  selector: 'hrms-status-page',
  imports: [MatButtonModule, RouterLink],
  template: `
    <section>
      <h1>{{ heading() }}</h1>
      <p>{{ message() }}</p>
      <a matButton="filled" routerLink="/home">Go to Home</a>
    </section>
  `,
  styles: `
    section {
      max-width: 36rem;
      padding: var(--hrms-space-6) var(--hrms-space-4);
    }
    h1 {
      margin: 0;
      font: var(--mat-sys-headline-small);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusPage {
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
}
