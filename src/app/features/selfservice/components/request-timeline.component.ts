import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { DocumentRequestResponse } from '../models/selfservice.model';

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
  readonly request = input.required<DocumentRequestResponse>();

  protected readonly steps = computed<Step[]>(() => {
    const { status, createdAt, decision, fulfilledAt } = this.request();
    const at = decision?.decidedAt ?? null;
    const note = decision?.reason;
    const steps: Step[] = [{ label: 'Submitted', icon: 'check_circle', at: createdAt }];
    switch (status) {
      case 'PENDING':
        steps.push({ label: 'Waiting for HR to decide', icon: 'schedule', at: null });
        break;
      case 'REJECTED':
        steps.push({ label: 'Rejected', icon: 'cancel', at, note });
        break;
      case 'CANCELLED':
        steps.push({ label: 'Cancelled', icon: 'cancel', at, note });
        break;
      case 'APPROVED':
        steps.push(
          { label: 'Approved', icon: 'check_circle', at, note },
          { label: 'HR is preparing the document', icon: 'schedule', at: null },
        );
        break;
      case 'FULFILLED':
        steps.push(
          { label: 'Approved', icon: 'check_circle', at, note },
          { label: 'Ready to download', icon: 'check_circle', at: fulfilledAt },
        );
    }
    return steps;
  });
}
