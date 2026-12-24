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
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { FormFieldErrorsComponent } from '../../../shared/components/form-field-errors.component';
import { ApiError } from '../../../shared/models/api.model';
import { applyServerErrors, showErrors } from '../../../shared/utils/forms';
import {
  CATEGORY_LABELS,
  CreateHrRequest,
  HR_REQUEST_CATEGORIES,
  HrRequestCategory,
} from '../models/selfservice.model';

/** Shown in a dialog. The page sends the request. */
@Component({
  selector: 'hrms-hr-request-form',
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
    <h2 mat-dialog-title>New HR request</h2>
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <mat-dialog-content>
        <p>
          Use My leave for leave and My attendance to correct a check-in. Do not include health,
          family or payment information.
        </p>
        <p>Fields marked * are required.</p>
        @for (problem of problems(); track $index) {
          <p class="failure" role="alert">{{ problem }}</p>
        }
        <mat-form-field>
          <mat-label>Category</mat-label>
          <mat-select formControlName="category">
            @for (category of categories; track category) {
              <mat-option [value]="category">{{ labels[category] }}</mat-option>
            }
          </mat-select>
          <mat-error>
            <hrms-form-field-errors
              [control]="form.controls.category"
              [messages]="{ required: 'Choose a category.' }"
            />
          </mat-error>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Subject</mat-label>
          <input matInput formControlName="subject" />
          <mat-error>
            <hrms-form-field-errors
              [control]="form.controls.subject"
              [messages]="{ required: 'Enter a subject.', pattern: 'Enter a subject.' }"
            />
          </mat-error>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Details</mat-label>
          <textarea matInput rows="5" formControlName="details"></textarea>
          <mat-error>
            <hrms-form-field-errors
              [control]="form.controls.details"
              [messages]="{ required: 'Enter the details.', pattern: 'Enter the details.' }"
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
export class HrRequestFormComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly builder = inject(NonNullableFormBuilder);

  readonly saving = input(false);
  readonly error = input<ApiError | null>(null);
  readonly send = output<CreateHrRequest>();

  readonly form = this.builder.group({
    category: this.builder.control<HrRequestCategory | ''>('', Validators.required),
    subject: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(160)]],
    details: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(4000)]],
  });
  protected readonly categories = HR_REQUEST_CATEGORIES;
  protected readonly labels = CATEGORY_LABELS;
  protected readonly problems = signal<string[]>([]);
  private readonly requestKey = crypto.randomUUID();

  constructor() {
    effect(() => {
      const error = this.error();
      untracked(() => this.problems.set(error ? applyServerErrors(this.form, error) : []));
    });
  }

  protected submit(): void {
    if (this.saving()) {
      return;
    }
    const { category, subject, details } = this.form.getRawValue();
    if (this.form.invalid || !category) {
      showErrors(this.form, this.host.nativeElement);
      return;
    }
    this.send.emit({
      requestKey: this.requestKey,
      category,
      subject: subject.trim(),
      details: details.trim(),
    });
  }
}
