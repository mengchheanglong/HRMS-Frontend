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
      background: var(--mat-sys-surface);
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: var(--mat-sys-corner-medium);
      color: var(--mat-sys-on-surface-variant);
    }
    mat-icon {
      padding: 0.75rem;
      box-sizing: content-box;
      border-radius: 50%;
      font-size: 1.5rem;
      color: var(--mat-sys-primary);
      background: var(--mat-sys-primary-container);
    }
    h2 {
      margin: var(--hrms-space-2) 0;
      font: var(--mat-sys-title-medium);
      color: var(--mat-sys-on-surface);
    }
    p {
      margin: 0 auto;
      max-width: 28rem;
      line-height: 1.6;
      &:not(:last-child) {
        margin-bottom: var(--hrms-space-4);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  readonly heading = input.required<string>();
  readonly message = input<string>();
  readonly icon = input('inbox');
}
