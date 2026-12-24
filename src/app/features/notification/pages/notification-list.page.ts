import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { NotificationCountStore } from '../../../core/services/notification-count.store';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { FilterBarComponent, FilterValues } from '../../../shared/components/filter-bar.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError } from '../../../shared/models/api.model';
import { injectListQuery, PAGE_SIZES } from '../../../shared/utils/list-query';
import { safePath } from '../../../shared/utils/safe-path';
import { ListSkeletonComponent } from '../components/list-skeleton.component';
import { NotificationItemComponent } from '../components/notification-item.component';
import { NOTIFICATION_TOPICS, NotificationResponse } from '../models/notification.model';
import { NotificationApi } from '../services/notification.api';

@Component({
  selector: 'hrms-notification-list-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatPaginatorModule,
    MatSelectModule,
    EmptyStateComponent,
    ErrorStateComponent,
    FilterBarComponent,
    PageHeaderComponent,
    ListSkeletonComponent,
    NotificationItemComponent,
  ],
  template: `
    <hrms-page-header heading="Notifications">
      <button matButton="outlined" type="button" [disabled]="busy()" (click)="readAll()">
        Mark all as read
      </button>
    </hrms-page-header>

    <hrms-filter-bar [form]="filters" (filters)="apply($event)">
      <mat-form-field>
        <mat-label>Show</mat-label>
        <mat-select [formControl]="filters.controls.unread">
          <mat-option value="">All notifications</mat-option>
          <mat-option value="true">Unread only</mat-option>
        </mat-select>
      </mat-form-field>
      <mat-form-field>
        <mat-label>About</mat-label>
        <mat-select [formControl]="filters.controls.about">
          <mat-option value="">Everything</mat-option>
          @for (topic of topics; track topic.label) {
            <mat-option [value]="topic.label">{{ topic.label }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
    </hrms-filter-bar>

    <p class="failure" role="alert">{{ failure() }}</p>

    @if (notifications.error()) {
      <hrms-error-state [error]="notifications.error()" (retry)="notifications.reload()" />
    } @else if (!notifications.hasValue()) {
      <hrms-list-skeleton />
    } @else if (rows().length === 0) {
      <hrms-empty-state
        icon="notifications_none"
        [heading]="filtered() ? 'Nothing matches these filters' : 'No notifications'"
        [message]="
          filtered()
            ? 'Clear the filters to see all notifications.'
            : 'Updates about your requests and announcements appear here.'
        "
      />
    } @else {
      <ul>
        @for (item of rows(); track item.id) {
          <li><hrms-notification-item [item]="item" (opened)="open($event)" /></li>
        }
      </ul>
      <mat-paginator
        [length]="total()"
        [pageIndex]="list.page()"
        [pageSize]="list.size()"
        [pageSizeOptions]="pageSizes"
        (page)="paged($event)"
      />
    }
  `,
  styles: `
    ul {
      display: grid;
      gap: var(--hrms-space-2);
      margin: 0 0 var(--hrms-space-4);
      padding: 0;
      list-style: none;
    }
    .failure {
      color: var(--mat-sys-error);
    }
    .failure:empty {
      display: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationListPage {
  private readonly api = inject(NotificationApi);
  private readonly count = inject(NotificationCountStore);
  private readonly router = inject(Router);

  protected readonly list = injectListQuery();
  protected readonly pageSizes = PAGE_SIZES;
  protected readonly filters = inject(NonNullableFormBuilder).group({ unread: '', about: '' });
  protected readonly topics = NOTIFICATION_TOPICS;
  /** Null until the filter bar has read the address, so the list loads once. */
  private readonly applied = signal<FilterValues | null>(null);
  protected readonly filtered = computed(() => Object.keys(this.applied() ?? {}).length > 0);
  protected readonly busy = signal(false);
  protected readonly failure = signal('');

  protected readonly notifications = rxResource({
    params: () => {
      const applied = this.applied();
      return applied
        ? {
            page: this.list.page(),
            size: this.list.size(),
            unread: applied['unread'] === 'true' || null,
            type: NOTIFICATION_TOPICS.find(({ label }) => label === applied['about'])?.types ?? [],
          }
        : undefined;
    },
    stream: ({ params }) => this.api.list(params),
  });
  protected readonly rows = computed(() =>
    this.notifications.hasValue() ? this.notifications.value().data : [],
  );
  protected readonly total = computed(() =>
    this.notifications.hasValue() ? this.notifications.value().meta.totalElements : 0,
  );

  constructor() {
    this.count.refresh();
  }

  protected apply(values: FilterValues): void {
    this.applied.set(values);
  }

  protected paged({ pageIndex, pageSize }: PageEvent): void {
    this.list.setPage({ page: pageSize === this.list.size() ? pageIndex : 0, size: pageSize });
  }

  /** Marks the notification read and opens its page. Only paths inside the app are followed. */
  protected open(item: NotificationResponse): void {
    this.failure.set('');
    const path = safePath(item.linkPath);
    if (!item.read) {
      // Not tied to this page: leaving it must not cancel the request.
      this.api.markRead(item.id).subscribe({
        next: () => {
          this.count.refresh();
          if (!path) {
            this.notifications.reload();
          }
        },
        error: (error: unknown) => this.fail(error),
      });
    }
    if (path) {
      void this.router.navigateByUrl(path);
    }
  }

  protected readAll(): void {
    this.failure.set('');
    this.busy.set(true);
    this.api
      .markAllRead()
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: () => {
          this.count.refresh();
          this.notifications.reload();
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  private fail(error: unknown): void {
    this.failure.set(
      error instanceof ApiError ? error.message : 'Something went wrong. Try again later.',
    );
  }
}
