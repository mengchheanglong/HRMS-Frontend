import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';

/** One traceable figure on the reports dashboard (FR-HRMS-24-04). */
@Component({
  selector: 'hrms-stat-tile',
  imports: [MatCardModule, RouterLink],
  template: `
    <mat-card appearance="outlined">
      <mat-card-content>
        <p class="label">{{ label() }}</p>
        <p class="value">{{ value() }}</p>
        @if (period()) {
          <p class="period">{{ period() }}</p>
        }
        @if (linkPath(); as path) {
          <a class="link" [routerLink]="path">{{ linkLabel() }}</a>
        }
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    mat-card {
      height: 100%;
    }
    .label {
      margin: 0 0 var(--hrms-space-2);
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-label-large);
    }
    .value {
      margin: 0 0 var(--hrms-space-2);
      font: var(--mat-sys-headline-medium);
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .period {
      margin: 0 0 var(--hrms-space-2);
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-small);
    }
    .link {
      font: var(--mat-sys-label-large);
      text-decoration: none;
    }
    .link:hover {
      text-decoration: underline;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatTileComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly period = input<string>();
  readonly linkPath = input<string | null>(null);
  readonly linkLabel = input('View list');
}
