import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { StatusChipComponent, StatusTone } from '../../../shared/components/status-chip.component';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { ConsumerStatus } from '../models/integration.model';

const CONSUMER_NAMES: Record<ConsumerStatus['consumer'], string> = {
  AMS: 'Academic Management System (AMS)',
  LMS: 'Learning Management System (LMS)',
};

@Component({
  selector: 'hrms-consumer-card',
  imports: [MatCardModule, StatusChipComponent, HrmsDateTimePipe],
  template: `
    <mat-card appearance="outlined">
      <mat-card-header>
        <mat-card-title>{{ title() }}</mat-card-title>
        <hrms-status-chip [status]="chipStatus()" [label]="chipLabel()" [tone]="chipTone()" />
      </mat-card-header>
      <mat-card-content>
        <dl class="metrics">
          <div>
            <dt>Last successful read</dt>
            <dd>
              @if (status().lastSuccessfulReadAt; as readAt) {
                {{ readAt | hrmsDateTime }}
              } @else {
                No request yet
              }
            </dd>
          </div>
          <div>
            <dt>Total requests</dt>
            <dd class="num">{{ status().totalRequests }}</dd>
          </div>
          <div>
            <dt>Successful</dt>
            <dd class="num">{{ status().successfulRequests }}</dd>
          </div>
          <div>
            <dt>Failed</dt>
            <dd class="num">{{ status().failedRequests }}</dd>
          </div>
        </dl>
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    mat-card {
      height: 100%;
    }
    mat-card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--hrms-space-2);
      margin-bottom: var(--hrms-space-4);
    }
    .metrics {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--hrms-space-4);
      margin: 0;
    }
    dt {
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-label-medium);
      margin-bottom: var(--hrms-space-1);
    }
    dd {
      margin: 0;
      font: var(--mat-sys-title-medium);
    }
    .num {
      font-variant-numeric: tabular-nums;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsumerCardComponent {
  readonly status = input.required<ConsumerStatus>();

  protected readonly title = computed(() => CONSUMER_NAMES[this.status().consumer]);

  protected readonly chipStatus = computed(() => {
    const s = this.status();
    if (s.totalRequests === 0) {
      return 'NO_REQUEST';
    }
    return s.failedRequests > 0 && s.successfulRequests === 0 ? 'FAILED' : 'ACTIVE';
  });

  protected readonly chipLabel = computed(() => {
    const s = this.status();
    if (s.totalRequests === 0) {
      return 'No request yet';
    }
    return s.failedRequests > 0 ? `${s.failedRequests} failed` : 'Healthy';
  });

  protected readonly chipTone = computed<StatusTone>(() => {
    const s = this.status();
    if (s.totalRequests === 0) {
      return 'neutral';
    }
    if (s.failedRequests > 0 && s.successfulRequests === 0) {
      return 'danger';
    }
    return s.failedRequests > 0 ? 'warning' : 'success';
  });
}
