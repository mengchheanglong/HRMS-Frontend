import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes.guard';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ValueComponent } from '../../../shared/components/value.component';
import { ApiError } from '../../../shared/models/api.model';
import { HrmsDatePipe } from '../../../shared/pipes/display.pipes';
import { fromIsoDate, todayInPhnomPenh, toIsoDate } from '../../../shared/utils/dates';
import { codeLabel } from '../../../shared/utils/labels';
import { ContactFormComponent } from '../components/contact-form.component';
import { dayCount, daysBetween } from '../components/elapsed';
import { LoadingLinesComponent } from '../components/loading-lines.component';
import { ScheduleWeekComponent } from '../components/schedule-week.component';
import { UpdateMyContactRequest } from '../models/selfservice.model';
import { SelfserviceApi } from '../services/selfservice.api';

const CONTRACT_NOTICE_DAYS = 60;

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
    ErrorStateComponent,
    PageHeaderComponent,
    StatusChipComponent,
    ValueComponent,
    HrmsDatePipe,
    ContactFormComponent,
    LoadingLinesComponent,
    ScheduleWeekComponent,
  ],
  templateUrl: './my-profile.page.html',
  styleUrl: './my-profile.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyProfilePage implements HasUnsavedChanges {
  private readonly api = inject(SelfserviceApi);
  private readonly snackBar = inject(MatSnackBar);
  private readonly editor = viewChild(ContactFormComponent);

  protected readonly label = codeLabel;
  protected readonly profile = rxResource({ stream: () => this.api.profile() });
  protected readonly contract = rxResource({ stream: () => this.api.contract() });

  private readonly today = todayInPhnomPenh();
  /** Shown when the contract ends within 60 days. */
  protected readonly contractEnds = computed(() => {
    const end = this.contract.hasValue() ? this.contract.value()?.endDate : null;
    const days = end ? daysBetween(this.today, end) : -1;
    return days < 0 || days > CONTRACT_NOTICE_DAYS
      ? null
      : days === 0
        ? 'today'
        : `in ${dayCount(days)}`;
  });

  protected readonly weekOffset = signal(0);
  protected readonly week = computed(() => weekOf(this.today, this.weekOffset()));
  protected readonly schedule = rxResource({
    params: () => this.week(),
    stream: ({ params }) => this.api.schedule(params.from, params.to),
  });

  protected readonly saving = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly stale = computed(() => this.error()?.code === 'STALE_VERSION');

  hasUnsavedChanges(): boolean {
    return this.editor()?.form.dirty ?? false;
  }

  protected save(request: UpdateMyContactRequest): void {
    this.error.set(null);
    this.saving.set(true);
    this.api
      .updateContact(request)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.editor()?.form.markAsPristine();
          this.snackBar.open('Contact details saved.', undefined, { duration: 4000 });
          this.profile.reload();
        },
        error: (error: unknown) => this.error.set(asApiError(error)),
      });
  }

  protected reload(): void {
    this.error.set(null);
    this.profile.reload();
  }
}

function asApiError(error: unknown): ApiError {
  return error instanceof ApiError
    ? error
    : new ApiError(0, {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong. Try again later.',
        fieldErrors: [],
        requestId: null,
        timestamp: null,
      });
}
