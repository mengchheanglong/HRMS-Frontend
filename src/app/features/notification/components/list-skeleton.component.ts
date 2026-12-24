import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Placeholder rows while a list or a record loads. */
@Component({
  selector: 'hrms-list-skeleton',
  template: `
    <p class="cdk-visually-hidden" role="status">Loading</p>
    @for (line of lines; track line) {
      <span aria-hidden="true"></span>
    }
  `,
  styles: `
    span {
      display: block;
      height: 4rem;
      margin-bottom: var(--hrms-space-3);
      border-radius: var(--mat-sys-corner-medium);
      background: var(--mat-sys-surface-container-high);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListSkeletonComponent {
  protected readonly lines = [1, 2, 3];
}
