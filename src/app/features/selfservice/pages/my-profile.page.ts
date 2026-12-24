import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ValueComponent } from '../../../shared/components/value.component';
import { HrmsDatePipe } from '../../../shared/pipes/display.pipes';
import { fromIsoDate, todayInPhnomPenh, toIsoDate } from '../../../shared/utils/dates';
import { LoadingLinesComponent } from '../components/loading-lines.component';
import { ScheduleWeekComponent } from '../components/schedule-week.component';
import { SelfserviceApi } from '../services/selfservice.api';

/** Monday to Sunday of the week that is `offset` weeks away from the given day. */
export function weekOf(today: string, offset: number): { from: string; to: string } {
  const monday = fromIsoDate(today) ?? new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + offset * 7);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { from: toIsoDate(monday) ?? today, to: toIsoDate(sunday) ?? today };
}

@Component({
  selector: 'hrms-my-profile-page',
  imports: [
    MatButtonModule,
    RouterLink,
    ErrorStateComponent,
    PageHeaderComponent,
    StatusChipComponent,
    ValueComponent,
    HrmsDatePipe,
    LoadingLinesComponent,
    ScheduleWeekComponent,
  ],
  templateUrl: './my-profile.page.html',
  styleUrl: './my-profile.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyProfilePage {
  private readonly api = inject(SelfserviceApi);

  protected readonly profile = rxResource({ stream: () => this.api.profile() });

  private readonly today = todayInPhnomPenh();
  protected readonly weekOffset = signal(0);
  protected readonly week = computed(() => weekOf(this.today, this.weekOffset()));
  protected readonly schedule = rxResource({
    params: () => this.week(),
    stream: ({ params }) => this.api.schedule(params.from, params.to),
  });
}
