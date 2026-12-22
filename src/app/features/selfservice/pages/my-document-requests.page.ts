import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';
import { Dialogs } from '../../../shared/components/dialogs';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { FilterBarComponent, FilterValues } from '../../../shared/components/filter-bar.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { codeLabel } from '../../../shared/utils/labels';
import { injectListQuery, PAGE_SIZES } from '../../../shared/utils/list-query';
import { DocumentRequestFormComponent } from '../components/document-request-form.component';
import { LoadingLinesComponent } from '../components/loading-lines.component';
import { RequestLabelPipe, requestLabel } from '../components/request-label.pipe';
import { RequestTimelineComponent } from '../components/request-timeline.component';
import { DOCUMENT_REQUEST_STATUSES, DocumentRequestResponse } from '../models/selfservice.model';
import { SelfserviceApi } from '../services/selfservice.api';

@Component({
  selector: 'hrms-my-document-requests-page',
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
    RequestLabelPipe,
    RequestTimelineComponent,
  ],
  template: `
    <hrms-page-header heading="My documents">
      <button matButton="filled" type="button" (click)="request()">Request a document</button>
    </hrms-page-header>

    <hrms-filter-bar [form]="filters" (filters)="apply($event)">
      <mat-form-field>
        <mat-label>Status</mat-label>
        <mat-select [formControl]="filters.controls.status">
          <mat-option value="">All statuses</mat-option>
          @for (status of statuses; track status) {
            <mat-option [value]="status">{{ label(status) }}</mat-option>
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
        heading="No document requests"
        message="Use Request a document to ask HR for a certificate or a letter."
      />
    } @else {
      @for (item of requests.value().data; track item.id) {
        <article>
          <header>
            <h2>{{ item | hrmsRequestLabel }}</h2>
            <hrms-status-chip [status]="item.status" [tone]="tone(item)" />
          </header>
          <p>{{ item.reason }}</p>
          <hrms-request-timeline [request]="item" />
          <div class="hrms-actions">
            @if (item.status === 'FULFILLED' && item.file) {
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
            @if (item.status === 'PENDING') {
              <button
                matButton
                type="button"
                [disabled]="busy()"
                [attr.aria-label]="'Cancel request: ' + (item | hrmsRequestLabel)"
                (click)="cancel(item)"
              >
                Cancel request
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
export class MyDocumentRequestsPage {
  private readonly api = inject(SelfserviceApi);
  private readonly dialog = inject(MatDialog);
  private readonly dialogs = inject(Dialogs);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly list = injectListQuery();
  protected readonly pageSizes = PAGE_SIZES;
  protected readonly statuses = DOCUMENT_REQUEST_STATUSES;
  protected readonly label = codeLabel;
  protected readonly filters = inject(NonNullableFormBuilder).group({ status: '' });
  private readonly status = signal('');
  protected readonly busy = signal(false);
  protected readonly failure = signal('');

  protected readonly requests = rxResource({
    params: () => ({
      page: this.list.page(),
      size: this.list.size(),
      status: this.status() ? [this.status()] : [],
    }),
    stream: ({ params }) => this.api.myDocumentRequests(params),
  });

  protected apply(values: FilterValues): void {
    this.status.set(values['status'] ?? '');
  }

  protected paged({ pageIndex, pageSize }: PageEvent): void {
    this.list.setPage({ page: pageSize === this.list.size() ? pageIndex : 0, size: pageSize });
  }

  /** Fulfilled is a good result, but the shared chip does not list it. */
  protected tone(item: DocumentRequestResponse): 'success' | undefined {
    return item.status === 'FULFILLED' ? 'success' : undefined;
  }

  protected request(): void {
    const opened = this.dialog.open(DocumentRequestFormComponent, { width: '32rem' });
    opened.componentInstance.send.subscribe((request) => {
      opened.componentRef?.setInput('error', null);
      opened.componentRef?.setInput('saving', true);
      this.api
        .createDocumentRequest(request)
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

  protected cancel(item: DocumentRequestResponse): void {
    this.dialogs
      .askReason({
        heading: 'Cancel this request?',
        message: `${requestLabel(item)}. HR will no longer prepare it.`,
        action: 'Cancel request',
      })
      .subscribe((reason) => {
        if (reason) {
          this.failure.set('');
          this.busy.set(true);
          this.api
            .cancelDocumentRequest(item.id, reason)
            .pipe(finalize(() => this.busy.set(false)))
            .subscribe({
              next: () => this.done('Request cancelled.'),
              error: (error: unknown) => this.fail(error),
            });
        }
      });
  }

  protected download(item: DocumentRequestResponse): void {
    this.failure.set('');
    this.busy.set(true);
    this.api
      .downloadDocument(item)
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
