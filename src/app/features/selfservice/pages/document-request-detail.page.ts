import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { filter, finalize, Observable } from 'rxjs';
import { SessionStore } from '../../../core/services/session.store';
import { Dialogs } from '../../../shared/components/dialogs';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { FileUploadComponent } from '../../../shared/components/file-upload.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ValueComponent } from '../../../shared/components/value.component';
import { ApiError } from '../../../shared/models/api.model';
import { LoadingLinesComponent } from '../components/loading-lines.component';
import { requestLabel } from '../components/request-label.pipe';
import { RequestTimelineComponent } from '../components/request-timeline.component';
import { DocumentRequestResponse } from '../models/selfservice.model';
import { SelfserviceApi } from '../services/selfservice.api';

@Component({
  selector: 'hrms-document-request-detail-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    EmptyStateComponent,
    ErrorStateComponent,
    FileUploadComponent,
    PageHeaderComponent,
    StatusChipComponent,
    ValueComponent,
    LoadingLinesComponent,
    RequestTimelineComponent,
  ],
  template: `
    <hrms-page-header
      [heading]="heading()"
      [breadcrumbs]="[{ label: 'Document requests', path: '/document-requests' }]"
    >
      @if (record(); as item) {
        <hrms-status-chip
          [status]="item.status"
          [tone]="item.status === 'FULFILLED' ? 'success' : undefined"
        />
      }
    </hrms-page-header>

    <p class="failure" role="alert">{{ notice() }}</p>

    @if (notFound()) {
      <hrms-empty-state
        heading="Request not found"
        message="It may have been removed, or the address is wrong."
      />
    } @else if (request.error()) {
      <hrms-error-state [error]="request.error()" (retry)="request.reload()" />
    } @else if (record(); as item) {
      <div class="card">
        <dl>
          <div>
            <dt>Employee</dt>
            <dd>{{ item.employee.fullName }} ({{ item.employee.staffNo }})</dd>
          </div>
          <div>
            <dt>Department</dt>
            <dd><hrms-value [text]="item.employee.departmentName" /></dd>
          </div>
          <div>
            <dt>Position</dt>
            <dd><hrms-value [text]="item.employee.positionTitle" /></dd>
          </div>
          <div class="wide">
            <dt>Reason</dt>
            <dd class="reason">{{ item.reason }}</dd>
          </div>
          @if (item.file) {
            <div class="wide">
              <dt>Uploaded document</dt>
              <dd>{{ item.file.fileName }}</dd>
            </div>
          }
        </dl>

        <h2>Progress</h2>
        <hrms-request-timeline [request]="item" />

        @if (item.status === 'PENDING' || item.status === 'APPROVED') {
          @if (isOwn()) {
            <p class="note">
              This is your own request. Another member of HR must decide and prepare it.
            </p>
          } @else {
            @if (item.type === 'SALARY_CERTIFICATE') {
              <p class="note">
                HR cannot see salaries. Ask a payroll officer to prepare this document, then upload
                it here.
              </p>
            }
            @if (item.status === 'PENDING') {
              <div class="hrms-actions">
                <button
                  matButton="filled"
                  type="button"
                  [disabled]="busy()"
                  (click)="approve(item)"
                >
                  Approve request
                </button>
                <button
                  matButton="outlined"
                  type="button"
                  [disabled]="busy()"
                  (click)="reject(item)"
                >
                  Reject request
                </button>
              </div>
            } @else {
              <form (submit)="fulfill(item, $event)" novalidate>
                <hrms-file-upload
                  label="Finished document"
                  accept=".pdf,.jpg,.jpeg,.png"
                  [formControl]="file"
                />
                <button matButton="filled" type="submit" [disabled]="busy()">
                  {{ busy() ? 'Uploading' : 'Upload and finish' }}
                </button>
              </form>
            }
          }
        }
      </div>
    } @else {
      <hrms-loading-lines />
    }
  `,
  styles: `
    .card {
      max-width: 60rem;
      padding: var(--hrms-space-4);
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: var(--mat-sys-corner-medium);
      background: var(--mat-sys-surface);
    }
    dl {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(14rem, 100%), 1fr));
      gap: var(--hrms-space-4);
      margin: 0;
    }
    .wide {
      grid-column: 1 / -1;
    }
    dt,
    .note {
      color: var(--mat-sys-on-surface-variant);
    }
    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
    .reason {
      white-space: pre-wrap;
    }
    h2 {
      margin: var(--hrms-space-6) 0 var(--hrms-space-3);
      font: var(--mat-sys-title-medium);
    }
    .hrms-actions,
    form {
      margin-top: var(--hrms-space-6);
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
export class DocumentRequestDetailPage {
  private readonly api = inject(SelfserviceApi);
  private readonly session = inject(SessionStore);
  private readonly dialogs = inject(Dialogs);
  private readonly snackBar = inject(MatSnackBar);

  /** From the route. */
  readonly id = input.required<string>();

  protected readonly request = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.documentRequest(params),
  });
  protected readonly record = computed(() =>
    this.request.hasValue() ? this.request.value() : undefined,
  );
  protected readonly heading = computed(() => {
    const record = this.record();
    return record ? requestLabel(record) : 'Document request';
  });
  protected readonly notFound = computed(() => {
    const error = this.request.error();
    return error instanceof ApiError && error.code === 'NOT_FOUND';
  });
  /** Only hides useless buttons. The server refuses these actions. */
  protected readonly isOwn = computed(
    () => this.record()?.employee.id === this.session.user()?.employee?.id,
  );
  protected readonly file = new FormControl<File | null>(null, [
    Validators.required,
    ({ value }) => (value ? null : { required: 'Choose the finished document.' }),
  ]);
  protected readonly busy = signal(false);
  protected readonly notice = signal('');

  protected approve(item: DocumentRequestResponse): void {
    this.dialogs
      .confirm({
        heading: 'Approve this request?',
        message: `${item.employee.fullName} is told that HR will prepare the document.`,
        action: 'Approve request',
      })
      .pipe(filter(Boolean))
      .subscribe(() => this.run(this.api.approve(item.id), 'Request approved.'));
  }

  protected reject(item: DocumentRequestResponse): void {
    this.dialogs
      .askReason({
        heading: 'Reject this request?',
        message: `${item.employee.fullName} will see this reason.`,
        action: 'Reject request',
      })
      .pipe(filter((reason) => reason !== null))
      .subscribe((reason) => this.run(this.api.reject(item.id, reason), 'Request rejected.'));
  }

  protected fulfill(item: DocumentRequestResponse, event: Event): void {
    event.preventDefault();
    const file = this.file.value;
    this.file.markAsTouched();
    if (!file || this.busy()) {
      return;
    }
    this.dialogs
      .confirm({
        heading: 'Upload and finish?',
        message: `${item.employee.fullName} can then download ${file.name}. It cannot be replaced afterwards.`,
        action: 'Upload document',
      })
      .pipe(filter(Boolean))
      .subscribe(() => this.run(this.api.fulfill(item.id, file), 'Document uploaded.'));
  }

  private run(action: Observable<DocumentRequestResponse>, success: string): void {
    this.notice.set('');
    this.busy.set(true);
    action.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: (saved) => {
        this.request.set(saved);
        this.snackBar.open(success, undefined, { duration: 4000 });
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  private fail(error: unknown): void {
    switch (error instanceof ApiError ? error.code : null) {
      case 'INVALID_STATE':
        this.notice.set('This was already updated.');
        this.request.reload();
        break;
      case 'SELF_ACTION_FORBIDDEN':
        this.notice.set('You cannot decide or finish your own request.');
        break;
      case 'FILE_TOO_LARGE':
        this.notice.set('The file is too large. Choose a file of up to 10 MB.');
        break;
      case 'FILE_TYPE_NOT_ALLOWED':
        this.notice.set('This file type is not allowed. Choose a PDF, JPEG or PNG file.');
        break;
      default:
        this.notice.set(
          error instanceof ApiError ? error.message : 'Something went wrong. Try again later.',
        );
    }
  }
}
