import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { HrmsDatePipe } from '../../../shared/pipes/display.pipes';
import { codeLabel } from '../../../shared/utils/labels';
import { AttentionItemResponse } from '../models/report.model';

/** Matters needing HR attention, each linking to its source (FR-HRMS-24-04). */
@Component({
  selector: 'hrms-attention-list',
  imports: [MatCardModule, RouterLink, EmptyStateComponent, StatusChipComponent, HrmsDatePipe],
  template: `
    @if (items().length === 0) {
      <hrms-empty-state
        heading="No matters need attention"
        message="Outstanding items from schedules, leave, appointments and contracts will appear here."
        icon="check_circle_outline"
      />
    } @else {
      <ul class="list">
        @for (item of items(); track $index) {
          <li>
            <mat-card appearance="outlined">
              <mat-card-content class="row">
                <div>
                  <hrms-status-chip
                    [status]="item.kind"
                    [label]="kindLabel(item.kind)"
                    tone="warning"
                  />
                  @if (item.employee; as emp) {
                    <p class="subject">{{ emp.fullName }} ({{ emp.staffNo }})</p>
                  }
                  @if (item.date) {
                    <p class="meta">
                      {{ item.date | hrmsDate }}
                      @if (item.daysLeft !== null) {
                        · {{ item.daysLeft }} days left
                      }
                    </p>
                  }
                </div>
                <a class="action" [routerLink]="item.linkPath">Review</a>
              </mat-card-content>
            </mat-card>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .list {
      display: grid;
      gap: var(--hrms-space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--hrms-space-3);
    }
    .subject {
      margin: var(--hrms-space-2) 0 0;
      font: var(--mat-sys-title-small);
    }
    .meta {
      margin: var(--hrms-space-1) 0 0;
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-small);
    }
    .action {
      font: var(--mat-sys-label-large);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttentionListComponent {
  readonly items = input.required<readonly AttentionItemResponse[]>();

  protected kindLabel(kind: string): string {
    return codeLabel(kind);
  }
}
