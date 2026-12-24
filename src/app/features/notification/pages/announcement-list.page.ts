import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { Permissions } from '../../../core/config/permissions';
import { SessionStore } from '../../../core/services/session.store';
import {
  CellDirective,
  DataTableComponent,
  TableColumn,
} from '../../../shared/components/data-table.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { FilterBarComponent, FilterValues } from '../../../shared/components/filter-bar.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { CanDirective } from '../../../shared/directives/can.directive';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { injectListQuery, PAGE_SIZES } from '../../../shared/utils/list-query';
import { ListSkeletonComponent } from '../components/list-skeleton.component';
import { AnnouncementResponse, AUDIENCE_LABELS } from '../models/notification.model';
import { NotificationApi } from '../services/notification.api';

const DEFAULT_SORT = 'publishedAt,desc';

/** Announcements for me. With announcement:manage, also the list to manage them. */
@Component({
  selector: 'hrms-announcement-list-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatInputModule,
    MatPaginatorModule,
    MatSelectModule,
    CanDirective,
    CellDirective,
    DataTableComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    FilterBarComponent,
    PageHeaderComponent,
    StatusChipComponent,
    HrmsDateTimePipe,
    ListSkeletonComponent,
  ],
  template: `
    <hrms-page-header heading="Announcements">
      <a *hrmsCan="manage" matButton="filled" routerLink="/announcements/new">New announcement</a>
    </hrms-page-header>

    <mat-button-toggle-group
      *hrmsCan="manage"
      aria-label="View"
      [value]="managing() ? 'manage' : 'mine'"
      (change)="show($event.value)"
    >
      <mat-button-toggle value="mine">For me</mat-button-toggle>
      <mat-button-toggle value="manage">Manage</mat-button-toggle>
    </mat-button-toggle-group>

    @if (managing()) {
      <hrms-filter-bar [form]="filters" (filters)="applied.set($event)">
        <mat-form-field>
          <mat-label>Search</mat-label>
          <input matInput [formControl]="filters.controls.q" />
          <mat-hint>At least 2 characters</mat-hint>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Status</mat-label>
          <mat-select [formControl]="filters.controls.status">
            <mat-option value="">All statuses</mat-option>
            <mat-option value="DRAFT">Draft</mat-option>
            <mat-option value="PUBLISHED">Published</mat-option>
            <mat-option value="WITHDRAWN">Withdrawn</mat-option>
          </mat-select>
        </mat-form-field>
      </hrms-filter-bar>
      <hrms-data-table
        caption="Announcements"
        [columns]="columns"
        [rows]="managedRows()"
        [loading]="managed.isLoading()"
        [error]="managed.error()"
        [meta]="managed.hasValue() ? managed.value().meta : undefined"
        [sort]="list.sort()"
        emptyHeading="No announcements"
        emptyMessage="Write one with New announcement, or clear the filters."
        (pageChange)="list.setPage($event)"
        (sortChange)="list.setSort($event)"
        (retry)="managed.reload()"
      >
        <ng-template hrmsCell="title" let-row>
          <a [routerLink]="['/announcements', row.id]">{{ row.title }}</a>
        </ng-template>
        <ng-template hrmsCell="status" let-row>
          <hrms-status-chip [status]="row.status" />
        </ng-template>
        <ng-template hrmsCell="publishedAt" let-row>
          {{ row.publishedAt | hrmsDateTime }}
        </ng-template>
      </hrms-data-table>
    } @else if (mine.error()) {
      <hrms-error-state [error]="mine.error()" (retry)="mine.reload()" />
    } @else if (!mine.hasValue()) {
      <hrms-list-skeleton />
    } @else if (mine.value().data.length === 0) {
      <hrms-empty-state
        icon="campaign"
        heading="No announcements"
        message="Current announcements for you appear here."
      />
    } @else {
      @for (item of mine.value().data; track item.id) {
        <article>
          <h2>{{ item.title }}</h2>
          <p class="time">{{ item.publishedAt | hrmsDateTime }}</p>
          <p class="body">{{ item.body }}</p>
        </article>
      }
      <mat-paginator
        [length]="mine.value().meta.totalElements"
        [pageIndex]="list.page()"
        [pageSize]="list.size()"
        [pageSizeOptions]="pageSizes"
        (page)="paged($event)"
      />
    }
  `,
  styles: `
    mat-button-toggle-group {
      margin-bottom: var(--hrms-space-4);
    }
    article {
      margin-bottom: var(--hrms-space-3);
      padding: var(--hrms-space-4);
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: var(--mat-sys-corner-medium);
      background: var(--mat-sys-surface);
      overflow-wrap: anywhere;
    }
    h2 {
      margin: 0;
      font: var(--mat-sys-title-medium);
    }
    .time {
      margin: var(--hrms-space-1) 0;
      color: var(--mat-sys-on-surface-variant);
    }
    .body {
      margin: 0;
      white-space: pre-wrap;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnnouncementListPage {
  private readonly api = inject(NotificationApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  /** From the address: "manage" shows the management list. */
  readonly view = input<string>();

  protected readonly manage = Permissions.ANNOUNCEMENT_MANAGE;
  protected readonly managing = computed(
    () => this.view() === 'manage' && this.session.hasAny([this.manage]),
  );
  protected readonly list = injectListQuery(DEFAULT_SORT);
  protected readonly pageSizes = PAGE_SIZES;
  protected readonly filters = inject(NonNullableFormBuilder).group({ q: '', status: '' });
  /** Null until the filter bar has read the address, so the list loads once. */
  protected readonly applied = signal<FilterValues | null>(null);

  protected readonly mine = rxResource({
    params: () =>
      this.managing() ? undefined : { page: this.list.page(), size: this.list.size() },
    stream: ({ params }) => this.api.myAnnouncements(params.page, params.size),
  });
  protected readonly managed = rxResource({
    params: () => {
      const applied = this.applied();
      if (!this.managing() || !applied) {
        return undefined;
      }
      const { q = '', status } = applied;
      return {
        page: this.list.page(),
        size: this.list.size(),
        sort: this.list.sort(),
        status: status ?? null,
        q: q.length >= 2 ? q : null,
      };
    },
    stream: ({ params }) => this.api.announcements(params),
  });
  protected readonly managedRows = computed(() =>
    this.managed.hasValue() ? this.managed.value().data : [],
  );
  protected readonly columns: TableColumn<AnnouncementResponse>[] = [
    { key: 'title', label: 'Title' },
    { key: 'audience', label: 'Audience', value: (row) => AUDIENCE_LABELS[row.audience] },
    { key: 'status', label: 'Status' },
    { key: 'publishedAt', label: 'Published', sortable: true },
    {
      key: 'reads',
      label: 'Read by',
      align: 'end',
      value: (row) => (row.status === 'DRAFT' ? null : `${row.readCount} of ${row.recipientCount}`),
    },
  ];

  protected show(view: string): void {
    this.filters.reset();
    this.applied.set(null);
    void this.router.navigate([], {
      queryParams: { view: view === 'manage' ? view : null },
    });
  }

  protected paged({ pageIndex, pageSize }: PageEvent): void {
    this.list.setPage({ page: pageSize === this.list.size() ? pageIndex : 0, size: pageSize });
  }
}
