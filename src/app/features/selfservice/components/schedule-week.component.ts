import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { HrmsDatePipe } from '../../../shared/pipes/display.pipes';
import { fromIsoDate } from '../../../shared/utils/dates';
import { ScheduleDay } from '../models/selfservice.model';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "08:00 to 17:00", "Holiday" or "Day off". */
export function scheduleText(day: ScheduleDay): string {
  switch (day.kind) {
    case 'HOLIDAY':
      return 'Holiday';
    case 'OFF':
      return 'Day off';
    default:
      return day.start && day.end ? `${day.start} to ${day.end}` : 'Workday';
  }
}

/** Workdays, holidays and days off. */
@Component({
  selector: 'hrms-schedule-week',
  imports: [HrmsDatePipe],
  template: `
    <ul>
      @for (day of days(); track day.date) {
        <li [class.free]="day.kind !== 'WORKDAY'">
          <span>{{ weekday(day) }}, {{ day.date | hrmsDate }}</span>
          <span class="time">{{ text(day) }}</span>
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: var(--hrms-space-1) var(--hrms-space-4);
      padding: var(--hrms-space-2) 0;
      border-bottom: 1px solid var(--mat-sys-outline-variant);
    }
    .free {
      color: var(--mat-sys-on-surface-variant);
    }
    .time {
      font-variant-numeric: tabular-nums;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScheduleWeekComponent {
  readonly days = input.required<readonly ScheduleDay[]>();
  protected readonly text = scheduleText;

  protected weekday(day: ScheduleDay): string {
    return WEEKDAYS[fromIsoDate(day.date)?.getDay() ?? 0];
  }
}
