import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Placeholder lines while a section loads. */
@Component({
  selector: 'hrms-loading-lines',
  template: `
    <p class="cdk-visually-hidden" role="status">Loading</p>
    @for (line of lines; track line) {
      <span aria-hidden="true"></span>
    }
  `,
  styles: `
    span {
      display: block;
      height: 1.5rem;
      margin-bottom: var(--hrms-space-2);
      border-radius: var(--mat-sys-corner-small);
      background: var(--mat-sys-surface-container-high);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadingLinesComponent {
  protected readonly lines = [1, 2, 3];
}
