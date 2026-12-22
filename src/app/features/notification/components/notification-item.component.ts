import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { NotificationResponse } from '../models/notification.model';

const ICONS: readonly (readonly [prefix: string, icon: string])[] = [
  ['LEAVE', 'event_available'],
  ['OVERTIME', 'more_time'],
  ['DOCREQ', 'description'],
  ['DOCUMENT', 'description'],
  ['PAY', 'receipt_long'],
  ['ANNOUNCEMENT', 'campaign'],
];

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
      background: var(--mat-sys-surface-container);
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
      color: var(--mat-sys-primary);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationItemComponent {
  readonly item = input.required<NotificationResponse>();
  readonly opened = output<NotificationResponse>();

  protected readonly icon = computed(
    () => ICONS.find(([prefix]) => this.item().type.startsWith(prefix))?.[1] ?? 'notifications',
  );
}
