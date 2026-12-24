import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { HrRequestResponse } from '../models/selfservice.model';

interface Step {
  label: string;
  icon: string;
  at: string | null;
  note?: string | null;
}

/** What happened to a request, and what comes next. */
@Component({
  selector: 'hrms-request-timeline',
  imports: [MatIconModule, HrmsDateTimePipe],
  template: `
    <ol aria-label="Progress">
      @for (step of steps(); track step.label) {
        <li>
          <mat-icon aria-hidden="true">{{ step.icon }}</mat-icon>
          <span>
            {{ step.label }}
            @if (step.at) {
              <span class="time">{{ step.at | hrmsDateTime }}</span>
            }
            @if (step.note) {
              <span class="note">Reason: {{ step.note }}</span>
            }
          </span>
        </li>
      }
    </ol>
  `,
  styles: `
    ol {
      display: grid;
      gap: var(--hrms-space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      gap: var(--hrms-space-2);
      overflow-wrap: anywhere;
    }
    mat-icon {
      flex-shrink: 0;
      font-size: 1.5rem;
      color: var(--mat-sys-on-surface-variant);
    }
    .time,
    .note {
      display: block;
      color: var(--mat-sys-on-surface-variant);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestTimelineComponent {
  readonly request = input.required<HrRequestResponse>();

  protected readonly steps = computed<Step[]>(() => {
    const { state, createdAt, assignedTo, reviewStartedAt, closedAt, decisionReason } =
      this.request();
    const steps: Step[] = [{ label: 'Submitted', icon: 'check_circle', at: createdAt }];
    if (reviewStartedAt) {
      steps.push({
        label: assignedTo ? `In review by ${assignedTo.name}` : 'In review',
        icon: state === 'IN_REVIEW' ? 'schedule' : 'check_circle',
        at: reviewStartedAt,
      });
    }
    switch (state) {
      case 'SUBMITTED':
        steps.push({ label: 'Waiting for HR', icon: 'schedule', at: null });
        break;
      case 'COMPLETED':
        steps.push({ label: 'Completed', icon: 'check_circle', at: closedAt });
        break;
      case 'REJECTED':
        steps.push({ label: 'Rejected', icon: 'cancel', at: closedAt, note: decisionReason });
        break;
      case 'WITHDRAWN':
        steps.push({ label: 'Withdrawn', icon: 'cancel', at: closedAt });
    }
    return steps;
  });
}
