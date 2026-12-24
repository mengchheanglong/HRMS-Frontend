import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { filter, finalize } from 'rxjs';
import { Dialogs } from '../../../shared/components/dialogs';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { FilterBarComponent, FilterValues } from '../../../shared/components/filter-bar.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { codeLabel } from '../../../shared/utils/labels';
import { injectListQuery, PAGE_SIZES } from '../../../shared/utils/list-query';
import { HrRequestFormComponent } from '../components/hr-request-form.component';
import { LoadingLinesComponent } from '../components/loading-lines.component';
import { HrResponseComponent } from '../components/hr-response.component';
import { RequestTimelineComponent } from '../components/request-timeline.component';
import {
  CATEGORY_LABELS,
  HR_REQUEST_STATES,
  HrRequestResponse,
  OPEN_STATES,
} from '../models/selfservice.model';
import { SelfserviceApi } from '../services/selfservice.api';

@Component({
  selector: 'hrms-my-hr-requests-page',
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
    StatusChipComponent,
    LoadingLinesComponent,
    HrResponseComponent,
    RequestTimelineComponent,
  ],
  template: `
    <hrms-page-header heading="My requests">
      <button matButton="filled" type="button" (click)="request()">New request</button>
    </hrms-page-header>

    <hrms-filter-bar [form]="filters" (filters)="apply($event)">
      <mat-form-field>
        <mat-label>Status</mat-label>
        <mat-select [formControl]="filters.controls.state">
          <mat-option value="">All statuses</mat-option>
          @for (state of states; track state) {
            <mat-option [value]="state">{{ label(state) }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
    </hrms-filter-bar>

    <p class="failure" role="alert">{{ failure() }}</p>

    @if (requests.error()) {
      <hrms-error-state [error]="requests.error()" (retry)="requests.reload()" />
    } @else if (!requests.hasValue()) {
      <hrms-loading-lines />
    } @else if (requests.value().data.length === 0) {
      <hrms-empty-state
        icon="description"
        heading="No HR requests"
        message="Use New request to ask HR for a confirmation letter or a profile correction."
      />
    } @else {
      @for (item of requests.value().data; track item.id) {
        <article>
          <header>
            <h2>{{ item.subject }}</h2>
            <hrms-status-chip [status]="item.state" [tone]="tone(item)" />
          </header>
          <p class="category">{{ labels[item.category] }}</p>
          <p>{{ item.details }}</p>
          <hrms-request-timeline [request]="item" />
          @if (item.state === 'COMPLETED') {
            <hrms-hr-response [request]="item" />
          }
          <div class="hrms-actions">
            @if (item.state === 'COMPLETED' && item.file) {
              <button
                matButton="outlined"
                type="button"
                [disabled]="busy()"
                [attr.aria-label]="'Download ' + item.file.fileName"
                (click)="download(item)"
              >
                Download
              </button>
            }
            @if (isOpen(item)) {
              <button
                matButton
                type="button"
                [disabled]="busy()"
                [attr.aria-label]="'Withdraw request: ' + item.subject"
                (click)="withdraw(item)"
              >
                Withdraw request
              </button>
            }
          </div>
        </article>
      }
      <mat-paginator
        [length]="requests.value().meta.totalElements"
        [pageIndex]="list.page()"
        [pageSize]="list.size()"
        [pageSizeOptions]="pageSizes"
        (page)="paged($event)"
      />
    }
  `,
  styles: `
    article {
      display: grid;
      gap: var(--hrms-space-3);
      margin-bottom: var(--hrms-space-3);
      padding: var(--hrms-space-4);
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: var(--mat-sys-corner-medium);
      background: var(--mat-sys-surface);
      overflow-wrap: anywhere;
    }
    header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--hrms-space-2);
    }
    h2 {
      margin: 0;
      font: var(--mat-sys-title-medium);
    }
    article p {
      margin: 0;
      white-space: pre-wrap;
    }
    .category {
      color: var(--mat-sys-on-surface-variant);
    }
    .failure {
      color: var(--mat-sys-error);
    }
    .failure:empty,
    .hrms-actions:empty {
      display: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyHrRequestsPage {
  private readonly api = inject(SelfserviceApi);
  private readonly dialog = inject(MatDialog);
  private readonly dialogs = inject(Dialogs);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly list = injectListQuery();
  protected readonly pageSizes = PAGE_SIZES;
  protected readonly states = HR_REQUEST_STATES;
  protected readonly label = codeLabel;
  protected readonly labels = CATEGORY_LABELS;
  protected readonly filters = inject(NonNullableFormBuilder).group({ state: '' });
  private readonly state = signal('');
  protected readonly busy = signal(false);
  protected readonly failure = signal('');

  protected readonly requests = rxResource({
    params: () => ({
      page: this.list.page(),
      size: this.list.size(),
      state: this.state() ? [this.state()] : [],
    }),
    stream: ({ params }) => this.api.myRequests(params),
  });

  protected apply(values: FilterValues): void {
    this.state.set(values['state'] ?? '');
  }

  protected paged({ pageIndex, pageSize }: PageEvent): void {
    this.list.setPage({ page: pageSize === this.list.size() ? pageIndex : 0, size: pageSize });
  }

  protected isOpen(item: HrRequestResponse): boolean {
    return OPEN_STATES.includes(item.state);
  }

  /** The shared chip does not list "in review". */
  protected tone(item: HrRequestResponse): 'warning' | undefined {
    return item.state === 'IN_REVIEW' ? 'warning' : undefined;
  }

  protected request(): void {
    const opened = this.dialog.open(HrRequestFormComponent, { width: '32rem' });
    opened.componentInstance.send.subscribe((request) => {
      opened.componentRef?.setInput('error', null);
      opened.componentRef?.setInput('saving', true);
      this.api
        .create(request)
        .pipe(finalize(() => opened.componentRef?.setInput('saving', false)))
        .subscribe({
          next: () => {
            opened.close();
            this.done('Request sent to HR.');
          },
          error: (error: unknown) =>
            error instanceof ApiError
              ? opened.componentRef?.setInput('error', error)
              : opened.close(),
        });
    });
  }

  protected withdraw(item: HrRequestResponse): void {
    this.dialogs
      .confirm({
        heading: 'Withdraw this request?',
        message: `${item.subject}. HR will no longer work on it. It stays in your history.`,
        action: 'Withdraw request',
      })
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.failure.set('');
        this.busy.set(true);
        this.api
          .withdraw(item.id)
          .pipe(finalize(() => this.busy.set(false)))
          .subscribe({
            next: () => this.done('Request withdrawn.'),
            error: (error: unknown) => this.fail(error),
          });
      });
  }

  protected download(item: HrRequestResponse): void {
    this.failure.set('');
    this.busy.set(true);
    this.api
      .downloadResponse(item)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({ error: (error: unknown) => this.fail(error) });
  }

  private done(message: string): void {
    this.snackBar.open(message, undefined, { duration: 4000 });
    this.requests.reload();
  }

  private fail(error: unknown): void {
    if (error instanceof ApiError && error.code === 'INVALID_STATE') {
      this.failure.set('This was already updated.');
      this.requests.reload();
      return;
    }
    this.failure.set(
      error instanceof ApiError ? error.message : 'Something went wrong. Try again later.',
    );
  }
}
