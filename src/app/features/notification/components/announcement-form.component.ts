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
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
  FormControl,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Option } from '../../../core/services/lookup.service';
import { FormFieldErrorsComponent } from '../../../shared/components/form-field-errors.component';
import { ApiError } from '../../../shared/models/api.model';
import { fromIsoDate, toIsoDate } from '../../../shared/utils/dates';
import { applyServerErrors, showErrors } from '../../../shared/utils/forms';
import { AnnouncementAudience, AnnouncementRequest } from '../models/notification.model';
import { AudiencePickerComponent } from './audience-picker.component';

/** NOT-04: departments and employees need at least one choice. */
function audienceChosen(group: AbstractControl): ValidationErrors | null {
  const audience = group.get('audience')?.value as AnnouncementAudience;
  for (const [name, needed] of [
    ['departmentIds', 'DEPARTMENTS'],
    ['employeeIds', 'EMPLOYEES'],
  ] as const) {
    const control = group.get(name);
    const missing = audience === needed && (control?.value as string[]).length === 0;
    if (missing && !control?.errors) {
      control?.setErrors({ required: true });
    } else if (!missing && control?.hasError('required')) {
      control.setErrors(null);
    }
  }
  return null;
}

/** Writes an announcement. The page saves it. */
@Component({
  selector: 'hrms-announcement-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    FormFieldErrorsComponent,
    AudiencePickerComponent,
  ],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <p class="note">Fields marked * are required.</p>
      @if (problems().length) {
        <div class="failure" role="alert">
          @for (problem of problems(); track $index) {
            <p>{{ problem }}</p>
          }
        </div>
      }
      <mat-form-field>
        <mat-label>Title</mat-label>
        <input matInput formControlName="title" />
        <mat-error>
          <hrms-form-field-errors
            [control]="form.controls.title"
            [messages]="{ required: 'Enter a title.', pattern: 'Enter a title.' }"
          />
        </mat-error>
      </mat-form-field>
      <mat-form-field>
        <mat-label>Message</mat-label>
        <textarea matInput formControlName="body" rows="8"></textarea>
        <mat-error>
          <hrms-form-field-errors
            [control]="form.controls.body"
            [messages]="{ required: 'Enter a message.', pattern: 'Enter a message.' }"
          />
        </mat-error>
      </mat-form-field>
      <hrms-audience-picker
        [controls]="form.controls"
        [departments]="departments()"
        [departmentsFailed]="departmentsFailed()"
      />
      <mat-form-field>
        <mat-label>Show until (optional)</mat-label>
        <input matInput formControlName="expiresOn" [matDatepicker]="picker" />
        <mat-datepicker-toggle matIconSuffix [for]="picker" />
        <mat-datepicker #picker />
        <mat-error>
          <hrms-form-field-errors [control]="form.controls.expiresOn" />
        </mat-error>
      </mat-form-field>
      <div class="hrms-actions">
        <button matButton="filled" type="submit" [disabled]="saving()">
          {{ saving() ? 'Saving' : 'Save draft' }}
        </button>
        <ng-content />
      </div>
    </form>
  `,
  styles: `
    form {
      display: grid;
      gap: var(--hrms-space-4);
      max-width: 48rem;
      padding: var(--hrms-space-6);
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: var(--mat-sys-corner-medium);
      background: var(--mat-sys-surface);
    }
    .note {
      margin: 0;
      color: var(--mat-sys-on-surface-variant);
    }
    .failure {
      color: var(--mat-sys-error);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnnouncementFormComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** The saved draft. Leave out for a new announcement. */
  readonly initial = input<AnnouncementRequest>();
  readonly departments = input<readonly Option[]>([]);
  readonly departmentsFailed = input(false);
  readonly saving = input(false);
  /** The last failed save. */
  readonly error = input<ApiError | null>(null);
  readonly save = output<AnnouncementRequest>();

  private readonly builder = inject(NonNullableFormBuilder);
  readonly form = this.builder.group(
    {
      title: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(160)]],
      body: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(5000)]],
      audience: this.builder.control<AnnouncementAudience>('ALL'),
      departmentIds: this.builder.control<string[]>([]),
      employeeIds: this.builder.control<string[]>([]),
      expiresOn: new FormControl<Date | null>(null),
    },
    { validators: audienceChosen },
  );
  protected readonly problems = signal<string[]>([]);

  constructor() {
    effect(() => {
      const initial = this.initial();
      if (initial) {
        untracked(() => this.form.reset({ ...initial, expiresOn: fromIsoDate(initial.expiresOn) }));
      }
    });
    effect(() => {
      const error = this.error();
      untracked(() =>
        // A stale record is explained by the page, which offers Reload.
        this.problems.set(
          error && error.code !== 'STALE_VERSION' && error.code !== 'INVALID_STATE'
            ? applyServerErrors(this.form, error)
            : [],
        ),
      );
    });
  }

  protected submit(): void {
    if (this.saving()) {
      return;
    }
    if (this.form.invalid) {
      showErrors(this.form, this.host.nativeElement);
      const { title, body, employeeIds } = this.form.controls;
      if (title.valid && body.valid && employeeIds.invalid) {
        // The picker's own field is not the invalid control, so showErrors cannot find it.
        this.host.nativeElement.querySelector<HTMLElement>('hrms-employee-picker input')?.focus();
      }
      return;
    }
    const value = this.form.getRawValue();
    this.save.emit({
      title: value.title.trim(),
      body: value.body.trim(),
      audience: value.audience,
      departmentIds: value.audience === 'DEPARTMENTS' ? value.departmentIds : [],
      employeeIds: value.audience === 'EMPLOYEES' ? value.employeeIds : [],
      expiresOn: toIsoDate(value.expiresOn),
    });
  }
}
