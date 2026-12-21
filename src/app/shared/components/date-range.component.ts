import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { FormFieldErrorsComponent } from './form-field-errors.component';

export type DateRangeForm = FormGroup<{
  from: FormControl<Date | null>;
  to: FormControl<Date | null>;
}>;

/** Start and end date. Build the group with the dateOrder validator, and send values with toIsoDate. */
@Component({
  selector: 'hrms-date-range',
  imports: [ReactiveFormsModule, MatDatepickerModule, MatFormFieldModule, FormFieldErrorsComponent],
  template: `
    <mat-form-field [formGroup]="group()">
      <mat-label>{{ label() }}</mat-label>
      <mat-date-range-input [rangePicker]="picker" [min]="min()" [max]="max()">
        <input matStartDate formControlName="from" placeholder="Start" aria-label="Start date" />
        <input matEndDate formControlName="to" placeholder="End" aria-label="End date" />
      </mat-date-range-input>
      <mat-datepicker-toggle matIconSuffix [for]="picker" />
      <mat-date-range-picker #picker />
      <mat-error>
        <hrms-form-field-errors [control]="from()" />
        <hrms-form-field-errors [control]="to()" />
      </mat-error>
    </mat-form-field>
  `,
  styles: `
    mat-form-field {
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DateRangeComponent {
  readonly group = input.required<DateRangeForm>();
  readonly label = input('Dates');
  readonly min = input<Date | null>(null);
  readonly max = input<Date | null>(null);

  protected readonly from = computed(() => this.group().controls.from);
  protected readonly to = computed(() => this.group().controls.to);
}
