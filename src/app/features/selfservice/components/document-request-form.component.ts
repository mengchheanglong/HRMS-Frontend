import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { FormFieldErrorsComponent } from '../../../shared/components/form-field-errors.component';
import { ApiError } from '../../../shared/models/api.model';
import { applyServerErrors, showErrors } from '../../../shared/utils/forms';
import { codeLabel } from '../../../shared/utils/labels';
import {
  CreateDocumentRequest,
  DOCUMENT_REQUEST_TYPES,
  DocumentRequestType,
} from '../models/selfservice.model';

/** Shown in a dialog. The page sends the request. */
@Component({
  selector: 'hrms-document-request-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    FormFieldErrorsComponent,
  ],
  template: `
    <h2 mat-dialog-title>Request a document</h2>
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <mat-dialog-content>
        <p>Fields marked * are required.</p>
        @for (problem of problems(); track $index) {
          <p class="failure" role="alert">{{ problem }}</p>
        }
        <mat-form-field>
          <mat-label>Document</mat-label>
          <mat-select formControlName="type">
            @for (type of types; track type) {
              <mat-option [value]="type">{{ label(type) }}</mat-option>
            }
          </mat-select>
          <mat-error>
            <hrms-form-field-errors
              [control]="form.controls.type"
              [messages]="{ required: 'Choose a document.' }"
            />
          </mat-error>
        </mat-form-field>
        @if (form.controls.otherTypeText.enabled) {
          <mat-form-field>
            <mat-label>Which document?</mat-label>
            <input matInput formControlName="otherTypeText" />
            <mat-error>
              <hrms-form-field-errors
                [control]="form.controls.otherTypeText"
                [messages]="{
                  required: 'Name the document you need.',
                  pattern: 'Name the document you need.',
                }"
              />
            </mat-error>
          </mat-form-field>
        }
        <mat-form-field>
          <mat-label>Reason</mat-label>
          <textarea matInput rows="3" formControlName="reason"></textarea>
          <mat-error>
            <hrms-form-field-errors
              [control]="form.controls.reason"
              [messages]="{ required: 'Enter a reason.', pattern: 'Enter a reason.' }"
            />
          </mat-error>
        </mat-form-field>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close>Go back</button>
        <button matButton="filled" type="submit" [disabled]="saving()">
          {{ saving() ? 'Sending' : 'Send request' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    mat-form-field {
      width: 100%;
      margin-bottom: var(--hrms-space-2);
    }
    .failure {
      color: var(--mat-sys-error);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DocumentRequestFormComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly builder = inject(NonNullableFormBuilder);

  readonly saving = input(false);
  readonly error = input<ApiError | null>(null);
  readonly send = output<CreateDocumentRequest>();

  readonly form = this.builder.group({
    type: this.builder.control<DocumentRequestType | ''>('', Validators.required),
    otherTypeText: [{ value: '', disabled: true }, [Validators.required, Validators.pattern(/\S/)]],
    reason: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(500)]],
  });
  protected readonly types = DOCUMENT_REQUEST_TYPES;
  protected readonly label = codeLabel;
  protected readonly problems = signal<string[]>([]);

  constructor() {
    const { type, otherTypeText } = this.form.controls;
    type.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((value) => (value === 'OTHER' ? otherTypeText.enable() : otherTypeText.disable()));
    effect(() => {
      const error = this.error();
      untracked(() => this.problems.set(error ? applyServerErrors(this.form, error) : []));
    });
  }

  protected submit(): void {
    if (this.saving()) {
      return;
    }
    const { type, otherTypeText, reason } = this.form.getRawValue();
    if (this.form.invalid || !type) {
      showErrors(this.form, this.host.nativeElement);
      return;
    }
    this.send.emit({
      type,
      otherTypeText: type === 'OTHER' ? otherTypeText.trim() : null,
      reason: reason.trim(),
    });
  }
}
