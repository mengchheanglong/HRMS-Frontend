import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Says what belongs here. Put the next step, if any, inside the element. */
@Component({
  selector: 'hrms-empty-state',
  imports: [MatIconModule],
  template: `
    <mat-icon>{{ icon() }}</mat-icon>
    <h2>{{ heading() }}</h2>
    @if (message()) {
      <p>{{ message() }}</p>
    }
    <ng-content />
  `,
  styles: `
    :host {
      display: block;
      padding: var(--hrms-space-8) var(--hrms-space-4);
      text-align: center;
      color: var(--mat-sys-on-surface-variant);
    }
    h2 {
      margin: var(--hrms-space-2) 0;
      font: var(--mat-sys-title-medium);
      color: var(--mat-sys-on-surface);
    }
    p {
      margin: 0 0 var(--hrms-space-4);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  readonly heading = input.required<string>();
  readonly message = input<string>();
  readonly icon = input('inbox');
}
