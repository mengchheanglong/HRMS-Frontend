import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { filter, finalize, Observable } from 'rxjs';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes.guard';
import { LookupService } from '../../../core/services/lookup.service';
import { Dialogs } from '../../../shared/components/dialogs';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { HrmsDatePipe, HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { AnnouncementFormComponent } from '../components/announcement-form.component';
import { ListSkeletonComponent } from '../components/list-skeleton.component';
import {
  AnnouncementRequest,
  AnnouncementResponse,
  AUDIENCE_LABELS,
} from '../models/notification.model';
import { NotificationApi } from '../services/notification.api';

@Component({
  selector: 'hrms-announcement-detail-page',
  imports: [
    MatButtonModule,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    StatusChipComponent,
    HrmsDatePipe,
    HrmsDateTimePipe,
    AnnouncementFormComponent,
    ListSkeletonComponent,
  ],
  template: `
    <hrms-page-header
      [heading]="record()?.title ?? 'Announcement'"
      [breadcrumbs]="[{ label: 'Announcements', path: '/announcements' }]"
    >
      @if (record(); as item) {
        <hrms-status-chip [status]="item.status" />
      }
    </hrms-page-header>

    <div role="alert">
      @if (notice()) {
        <p class="failure">{{ notice() }}</p>
      }
      @if (stale()) {
        <button matButton="outlined" type="button" (click)="reload()">Reload</button>
      }
    </div>

    @if (notFound()) {
      <hrms-empty-state
        heading="Announcement not found"
        message="It may have been removed, or the address is wrong."
      />
    } @else if (announcement.error()) {
      <hrms-error-state [error]="announcement.error()" (retry)="announcement.reload()" />
    } @else if (record(); as item) {
      @if (item.status === 'DRAFT') {
        <hrms-announcement-form
          [initial]="item"
          [departments]="departmentOptions()"
          [departmentsFailed]="!!departments.error()"
          [saving]="busy()"
          [error]="error()"
          (save)="update(item, $event)"
        >
          <button matButton="outlined" type="button" [disabled]="busy()" (click)="publish(item)">
            Publish announcement
          </button>
        </hrms-announcement-form>
      } @else {
        <article>
          <dl>
            <dt>Published</dt>
            <dd>{{ item.publishedAt | hrmsDateTime }}</dd>
            <dt>Audience</dt>
            <dd>{{ audienceText(item) }}</dd>
            <dt>Show until</dt>
            <dd>{{ item.expiresOn | hrmsDate }}</dd>
            <dt>Read by</dt>
            <dd>{{ item.readCount }} of {{ item.recipientCount }}</dd>
          </dl>
          <p class="body">{{ item.body }}</p>
          @if (item.status === 'PUBLISHED') {
            <button matButton="outlined" type="button" [disabled]="busy()" (click)="withdraw(item)">
              Withdraw announcement
            </button>
          }
        </article>
      }
    } @else {
      <hrms-list-skeleton />
    }
  `,
  styles: `
    article {
      max-width: 48rem;
      padding: var(--hrms-space-6);
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: var(--mat-sys-corner-medium);
      background: var(--mat-sys-surface);
    }
    dl {
      margin-top: 0;
      display: grid;
      grid-template-columns: max-content minmax(0, 1fr);
      gap: var(--hrms-space-2) var(--hrms-space-4);
    }
    dt {
      color: var(--mat-sys-on-surface-variant);
    }
    dd {
      margin: 0;
    }
    .body {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
    .failure {
      color: var(--mat-sys-error);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnnouncementDetailPage implements HasUnsavedChanges {
  private readonly api = inject(NotificationApi);
  private readonly lookup = inject(LookupService);
  private readonly dialogs = inject(Dialogs);
  private readonly snackBar = inject(MatSnackBar);
  private readonly editor = viewChild(AnnouncementFormComponent);

  /** From the route. */
  readonly id = input.required<string>();

  protected readonly announcement = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.announcement(params),
  });
  protected readonly departments = rxResource({ stream: () => this.lookup.departments() });
  protected readonly departmentOptions = computed(() =>
    this.departments.hasValue() ? this.departments.value() : [],
  );
  protected readonly record = computed(() =>
    this.announcement.hasValue() ? this.announcement.value() : undefined,
  );
  protected readonly notFound = computed(() => {
    const error = this.announcement.error();
    return error instanceof ApiError && error.code === 'NOT_FOUND';
  });
  protected readonly busy = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly notice = signal('');
  protected readonly stale = signal(false);

  hasUnsavedChanges(): boolean {
    return this.editor()?.form.dirty ?? false;
  }

  protected audienceText(item: AnnouncementResponse): string {
    if (item.audience === 'ALL') {
      return AUDIENCE_LABELS.ALL;
    }
    if (item.audience === 'EMPLOYEES') {
      return `${item.employeeIds.length} chosen employees`;
    }
    const names = this.departmentOptions()
      .filter(({ id }) => item.departmentIds.includes(id))
      .map(({ label }) => label);
    return names.length ? names.join(', ') : `${item.departmentIds.length} departments`;
  }

  protected update(item: AnnouncementResponse, request: AnnouncementRequest): void {
    this.run(this.api.update(item.id, { ...request, version: item.version }), 'Draft saved.');
  }

  protected publish(item: AnnouncementResponse): void {
    this.notice.set('');
    if (this.hasUnsavedChanges()) {
      this.notice.set('Save your changes before publishing.');
      return;
    }
    this.dialogs
      .confirm({
        heading: 'Publish this announcement?',
        message: `Audience: ${this.audienceText(item)}. They are notified, and the text can no longer be edited.`,
        action: 'Publish announcement',
      })
      .pipe(filter(Boolean))
      .subscribe(() => this.run(this.api.publish(item.id), 'Announcement published.'));
  }

  protected withdraw(item: AnnouncementResponse): void {
    this.dialogs
      .confirm({
        heading: 'Withdraw this announcement?',
        message: 'Staff can no longer see it. You cannot publish it again.',
        action: 'Withdraw announcement',
      })
      .pipe(filter(Boolean))
      .subscribe(() => this.run(this.api.withdraw(item.id), 'Announcement withdrawn.'));
  }

  protected reload(): void {
    this.stale.set(false);
    this.notice.set('');
    this.error.set(null);
    this.announcement.reload();
  }

  private run(action: Observable<AnnouncementResponse>, success: string): void {
    this.notice.set('');
    this.error.set(null);
    this.busy.set(true);
    action.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: (saved) => {
        this.stale.set(false);
        this.announcement.set(saved);
        this.snackBar.open(success, undefined, { duration: 4000 });
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  private fail(failure: unknown): void {
    const error = failure instanceof ApiError ? failure : null;
    this.error.set(error);
    switch (error?.code) {
      case 'STALE_VERSION':
        this.stale.set(true);
        this.notice.set('Someone else changed this record.');
        break;
      case 'INVALID_STATE':
        this.notice.set('This was already updated.');
        this.announcement.reload();
        break;
      case 'VALIDATION_FAILED':
        // The form shows these next to the fields. A published record has no form.
        break;
      default:
        this.notice.set(error?.message ?? 'Something went wrong. Try again later.');
    }
  }
}
