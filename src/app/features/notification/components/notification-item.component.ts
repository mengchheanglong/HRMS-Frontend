import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { NOTIFICATION_TOPICS, NotificationResponse } from '../models/notification.model';

@Component({
  selector: 'hrms-notification-item',
  imports: [MatIconModule, HrmsDateTimePipe],
  template: `
    <button type="button" [class.unread]="!item().read" (click)="opened.emit(item())">
      <mat-icon aria-hidden="true">{{ icon() }}</mat-icon>
      <span class="text">
        <span class="title">{{ item().title }}</span>
        <span>{{ item().body }}</span>
        <span class="time">{{ item().createdAt | hrmsDateTime }}</span>
      </span>
      @if (!item().read) {
        <span class="mark">Unread</span>
      }
    </button>
  `,
  styles: `
    button {
      display: flex;
      align-items: flex-start;
      gap: var(--hrms-space-3);
      width: 100%;
      padding: var(--hrms-space-3) var(--hrms-space-4);
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: var(--mat-sys-corner-medium);
      background: var(--mat-sys-surface);
      color: var(--mat-sys-on-surface);
      font: var(--mat-sys-body-medium);
      text-align: start;
      cursor: pointer;
    }
    button.unread {
      border-left: 4px solid var(--mat-sys-primary);
      background: var(--mat-sys-primary-container);
      color: var(--mat-sys-on-primary-container);
    }
    mat-icon {
      flex-shrink: 0;
      font-size: 1.5rem;
    }
    .text {
      display: grid;
      flex: 1;
      min-width: 0;
      gap: var(--hrms-space-1);
      overflow-wrap: anywhere;
    }
    .title {
      font: var(--mat-sys-title-small);
    }
    .time {
      color: var(--mat-sys-on-surface-variant);
    }
    .mark {
      font: var(--mat-sys-label-medium);
      color: var(--mat-sys-on-primary-container);
      font-weight: 700;
    }
    button.unread .time {
      color: inherit;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationItemComponent {
  readonly item = input.required<NotificationResponse>();
  readonly opened = output<NotificationResponse>();

  protected readonly icon = computed(
    () =>
      NOTIFICATION_TOPICS.find(({ types }) => types.includes(this.item().type))?.icon ??
      'notifications',
  );
}
