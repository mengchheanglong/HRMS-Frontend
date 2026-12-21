import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { codeLabel } from '../utils/labels';

export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral';

const TONES: Record<Exclude<StatusTone, 'neutral'>, ReadonlySet<string>> = {
  success: new Set([
    'ACTIVE',
    'APPROVED',
    'PAID',
    'COMPLETED',
    'PUBLISHED',
    'PRESENT',
    'FINALIZED',
    'HIRED',
    'APPLIED',
    'DONE',
    'RETURNED',
    'ISSUED',
  ]),
  warning: new Set([
    'PENDING',
    'SUBMITTED',
    'UPCOMING',
    'SUSPENDED',
    'LATE',
    'IN_PROGRESS',
    'EXPIRING',
    'SCHEDULED',
  ]),
  danger: new Set(['REJECTED', 'OVERDUE', 'FAILED', 'ABSENT', 'TERMINATED', 'LOST']),
};

/** One look for every status. Anything not listed above is grey; pass a tone to change that. */
@Component({
  selector: 'hrms-status-chip',
  template: `{{ text() }}`,
  styles: `
    :host {
      display: inline-block;
      padding: 0 var(--hrms-space-2);
      border-radius: 1rem;
      font: var(--mat-sys-label-medium);
      line-height: 1.5rem;
      white-space: nowrap;
      color: var(--hrms-neutral);
      background: var(--hrms-neutral-surface);
    }
    :host(.success) {
      color: var(--hrms-success);
      background: var(--hrms-success-surface);
    }
    :host(.warning) {
      color: var(--hrms-warning);
      background: var(--hrms-warning-surface);
    }
    :host(.danger) {
      color: var(--hrms-danger);
      background: var(--hrms-danger-surface);
    }
  `,
  host: { '[class]': 'colour()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusChipComponent {
  readonly status = input.required<string>();
  readonly label = input<string>();
  readonly tone = input<StatusTone>();

  protected readonly text = computed(() => this.label() ?? codeLabel(this.status()));
  protected readonly colour = computed(
    () =>
      this.tone() ??
      (Object.keys(TONES) as (keyof typeof TONES)[]).find((t) => TONES[t].has(this.status())) ??
      'neutral',
  );
}
