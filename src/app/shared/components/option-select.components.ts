import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { of } from 'rxjs';
import { LookupService, Option } from '../../core/services/lookup.service';
import { FormControlBase } from './form-control.base';

const TEMPLATE = `
  <mat-form-field>
    <mat-label>{{ label() }}</mat-label>
    <mat-select
      [value]="value()"
      [disabled]="disabled()"
      [required]="required"
      [errorStateMatcher]="matcher"
      (selectionChange)="change($event.value)"
      (closed)="onTouched()"
      (blur)="onTouched()"
    >
      @if (!required) {
        <mat-option [value]="null">{{ emptyLabel() }}</mat-option>
      }
      @for (option of options(); track option.id) {
        <mat-option [value]="option.id">{{ option.label }}</mat-option>
      }
    </mat-select>
    <mat-hint>{{ failed() ? 'The list could not be loaded.' : hint() }}</mat-hint>
    <mat-error>{{ error }}</mat-error>
  </mat-form-field>
`;
const STYLES = 'mat-form-field { width: 100%; }';

/** The form value is the department ID or null. */
@Component({
  selector: 'hrms-department-select',
  imports: [MatFormFieldModule, MatSelectModule],
  template: TEMPLATE,
  styles: STYLES,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartmentSelectComponent extends FormControlBase<string> {
  private readonly lookup = inject(LookupService);
  private readonly list = rxResource({ stream: () => this.lookup.departments() });

  readonly emptyLabel = input('All departments');
  protected readonly hint = computed(() => '');
  protected readonly failed = computed(() => this.list.error() !== undefined);
  protected readonly options = computed<Option[]>(() =>
    this.list.hasValue() ? this.list.value() : [],
  );
}

/** Positions of one department. The form value is the position ID or null. */
@Component({
  selector: 'hrms-position-select',
  imports: [MatFormFieldModule, MatSelectModule],
  template: TEMPLATE,
  styles: STYLES,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PositionSelectComponent extends FormControlBase<string> {
  private readonly lookup = inject(LookupService);
  readonly departmentId = input.required<string | null>();
  readonly emptyLabel = input('All positions');

  private readonly list = rxResource({
    params: () => this.departmentId(),
    stream: ({ params }) => (params ? this.lookup.positions(params) : of([])),
  });
  protected readonly hint = computed(() =>
    this.departmentId() ? '' : 'Choose a department first',
  );
  protected readonly failed = computed(() => this.list.error() !== undefined);
  protected readonly options = computed<Option[]>(() =>
    this.list.hasValue() ? this.list.value() : [],
  );
}
