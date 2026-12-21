import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { catchError, debounceTime, of, Subject, switchMap } from 'rxjs';
import { LookupService } from '../../core/services/lookup.service';
import { EmployeeSummary } from '../models/api.model';
import { FormControlBase } from './form-control.base';

/** Finds an active employee by name or staff number. The form value is an EmployeeSummary or null. */
@Component({
  selector: 'hrms-employee-picker',
  imports: [MatAutocompleteModule, MatFormFieldModule, MatInputModule],
  template: `
    <mat-form-field>
      <mat-label>{{ label() }}</mat-label>
      <input
        #search
        matInput
        type="text"
        autocomplete="off"
        [value]="text()"
        [matAutocomplete]="list"
        [disabled]="disabled()"
        [required]="required"
        [errorStateMatcher]="matcher"
        (input)="onInput(search.value)"
        (focus)="onFocus()"
        (blur)="onTouched()"
      />
      <mat-autocomplete
        #list="matAutocomplete"
        [displayWith]="display"
        (optionSelected)="onSelect($event.option.value)"
      >
        @for (employee of results(); track employee.id) {
          <mat-option [value]="employee">
            {{ employee.fullName }} ({{ employee.staffNo }})
            @if (employee.departmentName) {
              <small>{{ employee.departmentName }}</small>
            }
          </mat-option>
        }
      </mat-autocomplete>
      <mat-hint>{{ hint() }}</mat-hint>
      <mat-error>{{ error }}</mat-error>
    </mat-form-field>
  `,
  styles: `
    mat-form-field {
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeePickerComponent extends FormControlBase<EmployeeSummary> {
  private readonly lookup = inject(LookupService);
  private readonly searches = new Subject<string>();

  /** Limits the search to one department. */
  readonly departmentId = input<string | null>(null);

  protected readonly text = signal('');
  protected readonly results = signal<EmployeeSummary[]>([]);
  protected readonly hint = signal('Search by name or staff number');
  protected readonly display = (employee: EmployeeSummary | string | null): string =>
    typeof employee === 'string'
      ? employee
      : employee
        ? `${employee.fullName} (${employee.staffNo})`
        : '';

  constructor() {
    super();
    effect(() => {
      const value = this.value();
      if (value) {
        this.text.set(this.display(value));
      }
    });
    this.searches
      .pipe(
        debounceTime(250),
        switchMap((text) =>
          this.lookup.employees(text, this.departmentId()).pipe(catchError(() => of(null))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((found) => {
        this.results.set(found ?? []);
        this.hint.set(
          found === null
            ? 'The search failed. Type again to retry.'
            : found.length === 0
              ? 'No active employee matches'
              : 'Search by name or staff number',
        );
      });
  }

  override writeValue(value: EmployeeSummary | null): void {
    super.writeValue(value);
    this.text.set(this.display(value));
  }

  protected onFocus(): void {
    if (this.results().length === 0) {
      this.searches.next('');
    }
  }

  /** Typing after a selection clears it, so the form never holds a person the text does not show. */
  protected onInput(text: string): void {
    this.text.set(text);
    if (this.value()) {
      this.change(null);
    }
    this.searches.next(text.trim());
  }

  protected onSelect(employee: EmployeeSummary): void {
    this.change(employee);
  }
}
