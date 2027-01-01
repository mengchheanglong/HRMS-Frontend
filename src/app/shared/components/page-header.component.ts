import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface Breadcrumb {
  label: string;
  path: string;
}

/** Page title and breadcrumbs. Put the main action, and a status chip if any, inside the element. */
@Component({
  selector: 'hrms-page-header',
  imports: [RouterLink],
  template: `
    @if (breadcrumbs().length) {
      <nav aria-label="Breadcrumb">
        <ol>
          @for (crumb of breadcrumbs(); track crumb.path) {
            <li>
              <a [routerLink]="crumb.path">{{ crumb.label }}</a>
            </li>
          }
        </ol>
      </nav>
    }
    <div class="row">
      <h1>{{ heading() }}</h1>
      <div class="hrms-actions"><ng-content /></div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      margin-bottom: var(--hrms-space-6);
    }
    ol {
      display: flex;
      flex-wrap: wrap;
      margin: 0 0 var(--hrms-space-2);
      padding: 0;
      list-style: none;
    }
    li::after {
      content: '/';
      padding: 0 var(--hrms-space-2);
      color: var(--mat-sys-on-surface-variant);
    }
    .hrms-actions:empty {
      display: none;
    }
    @media (max-width: 599px) {
      .hrms-actions {
        width: 100%;
      }
    }
    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--hrms-space-3);
    }
    h1 {
      margin: 0;
      font: 600 clamp(1.65rem, 2.3vw, 2.125rem)/1.25 var(--hrms-display);
      color: var(--mat-sys-primary);

      overflow-wrap: anywhere;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeaderComponent {
  readonly heading = input.required<string>();
  readonly breadcrumbs = input<readonly Breadcrumb[]>([]);
}
