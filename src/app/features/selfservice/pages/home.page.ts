import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { NAVIGATION } from '../../../core/config/navigation';
import { SessionStore } from '../../../core/services/session.store';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { HrmsDatePipe, HrmsDateTimePipe, HrmsDaysPipe } from '../../../shared/pipes/display.pipes';
import { fromIsoDate, todayInPhnomPenh } from '../../../shared/utils/dates';
import { HomeTileComponent } from '../components/home-tile.component';
import { scheduleText } from '../components/schedule-week.component';
import { RequestTimelineComponent } from '../components/request-timeline.component';
import { CATEGORY_LABELS, OPEN_STATES } from '../models/selfservice.model';
import { SelfserviceApi } from '../services/selfservice.api';

const SHOWN = 3;
/** The menu entries worth a shortcut. The user sees those that their account may open. */
const QUICK_LINKS = [
  '/hr-requests',
  '/employees',
  '/attendance',
  '/reports',
  '/admin/users',
  '/admin/audit',
];

@Component({
  selector: 'hrms-home-page',
  imports: [
    MatIconModule,
    RequestTimelineComponent,
    RouterLink,
    HomeTileComponent,
    DatePipe,
    StatusChipComponent,
    HrmsDatePipe,
    HrmsDateTimePipe,
    HrmsDaysPipe,
  ],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  private readonly api = inject(SelfserviceApi);
  protected readonly session = inject(SessionStore);
  protected readonly today = todayInPhnomPenh();
  protected readonly calendarDate = fromIsoDate(this.today);

  /** Undefined keeps an employee tile from loading for an account without an employee. */
  private readonly employeeDay = () => (this.session.isEmployee() ? this.today : undefined);

  protected readonly schedule = rxResource({
    params: this.employeeDay,
    stream: ({ params }) => this.api.schedule(params, params),
  });
  protected readonly todayText = computed(() => {
    const day = this.schedule.hasValue()
      ? this.schedule.value().days.find(({ date }) => date === this.today)
      : undefined;
    return day ? scheduleText(day) : 'No schedule for today.';
  });

  protected readonly balances = rxResource({
    params: this.employeeDay,
    stream: ({ params }) => this.api.leaveBalances(params.slice(0, 4)),
  });

  protected readonly openRequests = rxResource({
    params: this.employeeDay,
    stream: () => this.api.myRequests({ page: 0, size: SHOWN, state: OPEN_STATES }),
  });

  protected readonly categories = CATEGORY_LABELS;
  protected readonly previewSize = SHOWN;
  protected readonly tasks = rxResource({ stream: () => this.api.openTasks() });
  protected readonly nextTasks = computed(() =>
    this.tasks.hasValue()
      ? [...this.tasks.value().data]
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
          .slice(0, SHOWN)
      : [],
  );
  protected readonly unread = rxResource({ stream: () => this.api.unreadCount() });
  protected readonly announcements = rxResource({ stream: () => this.api.announcements(SHOWN) });

  protected readonly links = computed(() =>
    NAVIGATION.flatMap(({ items }) => items).filter(
      (item) =>
        QUICK_LINKS.includes(item.path) &&
        this.session.hasAny(item.permissions) &&
        (!item.employeeOnly || this.session.isEmployee()),
    ),
  );
}
