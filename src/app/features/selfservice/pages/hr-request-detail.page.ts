import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { filter, finalize, Observable } from 'rxjs';
import { SessionStore } from '../../../core/services/session.store';
import { Dialogs } from '../../../shared/components/dialogs';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { FileUploadComponent } from '../../../shared/components/file-upload.component';
import { FormFieldErrorsComponent } from '../../../shared/components/form-field-errors.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ValueComponent } from '../../../shared/components/value.component';
import { ApiError } from '../../../shared/models/api.model';
import { HrResponseComponent } from '../components/hr-response.component';
import { LoadingLinesComponent } from '../components/loading-lines.component';
import { RequestTimelineComponent } from '../components/request-timeline.component';
import { CATEGORY_LABELS, HrRequestResponse, OPEN_STATES } from '../models/selfservice.model';
import { SelfserviceApi } from '../services/selfservice.api';

@Component({
  selector: 'hrms-hr-request-detail-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    EmptyStateComponent,
    ErrorStateComponent,
    FileUploadComponent,
    FormFieldErrorsComponent,
    HrResponseComponent,
    PageHeaderComponent,
    StatusChipComponent,
    ValueComponent,
    LoadingLinesComponent,
    RequestTimelineComponent,
  ],
  template: `
    <hrms-page-header
      [heading]="record()?.subject ?? 'HR request'"
      [breadcrumbs]="[{ label: 'HR requests', path: '/hr-requests' }]"
    >
      @if (record(); as item) {
        <hrms-status-chip
          [status]="item.state"
          [tone]="item.state === 'IN_REVIEW' ? 'warning' : undefined"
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
            <dt>Unit</dt>
            <dd><hrms-value [text]="item.employee.departmentName" /></dd>
          </div>
          <div>
            <dt>Position</dt>
            <dd><hrms-value [text]="item.employee.positionTitle" /></dd>
          </div>
          <div>
            <dt>Category</dt>
            <dd>{{ labels[item.category] }}</dd>
          </div>
          <div class="wide">
            <dt>Details</dt>
            <dd class="details">{{ item.details }}</dd>
          </div>
        </dl>

        <h2>Progress</h2>
        <hrms-request-timeline [request]="item" />

        @if (item.state === 'COMPLETED') {
          <hrms-hr-response [request]="item" />
        }

        @if (isOpen()) {
          @if (isOwn()) {
            <p class="note">This is your own request. Another HR officer must handle it.</p>
          } @else if (isMine()) {
            @if (item.category === 'PROFILE_CORRECTION') {
              <p class="note">
                Completing this request changes no employee data. Correct the profile on the
                employee page first.
              </p>
            }
            <form (submit)="complete(item, $event)" novalidate>
              <mat-form-field>
                <mat-label>Response</mat-label>
                <textarea matInput rows="5" [formControl]="text"></textarea>
                <mat-hint>Enter a response, add a document, or both.</mat-hint>
                <mat-error><hrms-form-field-errors [control]="text" /></mat-error>
              </mat-form-field>
              <hrms-file-upload
                label="Response document"
                accept=".pdf,.png,.jpg,.jpeg,.txt"
                [maxMegabytes]="5"
                [formControl]="file"
              />
              <div class="hrms-actions">
                <button matButton="filled" type="submit" [disabled]="busy()">
                  Complete request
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
            </form>
          } @else {
            <div class="hrms-actions">
              <button matButton="filled" type="button" [disabled]="busy()" (click)="take(item)">
                {{ item.assignedTo ? 'Take over' : 'Start review' }}
              </button>
            </div>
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
    .details {
      white-space: pre-wrap;
    }
    h2 {
      margin: var(--hrms-space-6) 0 var(--hrms-space-3);
      font: var(--mat-sys-title-medium);
    }
    .hrms-actions,
    form,
    hrms-hr-response {
      margin-top: var(--hrms-space-6);
    }
    form {
      display: grid;
      gap: var(--hrms-space-3);
      justify-items: start;
    }
    mat-form-field {
      width: 100%;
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
export class HrRequestDetailPage {
  private readonly api = inject(SelfserviceApi);
  private readonly session = inject(SessionStore);
  private readonly dialogs = inject(Dialogs);
  private readonly snackBar = inject(MatSnackBar);

  /** From the route. */
  readonly id = input.required<string>();

  protected readonly labels = CATEGORY_LABELS;
  protected readonly request = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.request(params),
  });
  protected readonly record = computed(() =>
    this.request.hasValue() ? this.request.value() : undefined,
  );
  protected readonly notFound = computed(() => {
    const error = this.request.error();
    return error instanceof ApiError && error.code === 'NOT_FOUND';
  });
  protected readonly isOpen = computed(() => {
    const record = this.record();
    return !!record && OPEN_STATES.includes(record.state);
  });
  // These two only hide useless buttons. The server refuses the actions.
  protected readonly isOwn = computed(() => {
    const employee = this.session.user()?.employee;
    return !!employee && this.record()?.employee.id === employee.id;
  });
  protected readonly isMine = computed(() => {
    const officer = this.record()?.assignedTo;
    return !!officer && officer.id === this.session.user()?.id;
  });
  protected readonly text = new FormControl('', {
    nonNullable: true,
    validators: Validators.maxLength(4000),
  });
  protected readonly file = new FormControl<File | null>(null);
  protected readonly busy = signal(false);
  protected readonly notice = signal('');

  protected take(item: HrRequestResponse): void {
    if (!item.assignedTo) {
      this.run(this.api.take(item.id, null), 'You are now responsible for this request.');
      return;
    }
    this.dialogs
      .askReason({
        heading: 'Take over this request?',
        message: `${item.assignedTo.name} is reviewing it now.`,
        action: 'Take over',
      })
      .pipe(filter((reason) => reason !== null))
      .subscribe((reason) =>
        this.run(this.api.take(item.id, reason), 'You are now responsible for this request.'),
      );
  }

  protected reject(item: HrRequestResponse): void {
    this.dialogs
      .askReason({
        heading: 'Reject this request?',
        message: `${item.employee.fullName} will see this reason.`,
        action: 'Reject request',
      })
      .pipe(filter((reason) => reason !== null))
      .subscribe((reason) => this.run(this.api.reject(item.id, reason), 'Request rejected.'));
  }

  protected complete(item: HrRequestResponse, event: Event): void {
    event.preventDefault();
    const text = this.text.value.trim();
    const file = this.file.value;
    if (this.busy() || this.text.invalid) {
      return;
    }
    if (!text && !file) {
      this.notice.set('Enter a response or add a document first.');
      return;
    }
    this.dialogs
      .confirm({
        heading: 'Complete this request?',
        message: `${item.employee.fullName} will see your response. It cannot be changed afterwards.`,
        action: 'Complete request',
      })
      .pipe(filter(Boolean))
      .subscribe(() =>
        this.run(this.api.complete(item.id, text || null, file), 'Request completed.'),
      );
  }

  private run(action: Observable<HrRequestResponse>, success: string): void {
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
        this.notice.set('You cannot handle your own request.');
        break;
      case 'FILE_TOO_LARGE':
        this.notice.set('The file is too large. Choose a file of up to 5 MB.');
        break;
      case 'FILE_TYPE_NOT_ALLOWED':
        this.notice.set('This file type is not allowed. Choose a PDF, PNG, JPEG or TXT file.');
        break;
      default:
        this.notice.set(
          error instanceof ApiError ? error.message : 'Something went wrong. Try again later.',
        );
    }
  }
}
