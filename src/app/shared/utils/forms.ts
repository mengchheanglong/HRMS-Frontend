import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';
import { ApiError } from '../models/api.model';

const MESSAGES: Record<string, (detail: Record<string, unknown>) => string> = {
  required: () => 'Enter a value.',
  email: () => 'Enter an email address, such as name@example.com.',
  minlength: (detail) => `Use at least ${detail['requiredLength']} characters.`,
  maxlength: (detail) => `Use at most ${detail['requiredLength']} characters.`,
  min: (detail) => `Enter ${detail['min']} or more.`,
  max: (detail) => `Enter ${detail['max']} or less.`,
  pattern: () => 'Check the format.',
  dateOrder: () => 'The end date must be on or after the start date.',
  mismatch: () => 'The two values are different.',
  matDatepickerParse: () => 'Enter a date, such as 15 Jan 2027.',
  matStartDateInvalid: () => 'The start date is after the end date.',
  matEndDateInvalid: () => 'The end date is before the start date.',
};

/** The first message for a control. A parse error comes first, because the value is then empty too. */
export function firstError(errors: ValidationErrors | null): string | null {
  if (!errors) {
    return null;
  }
  if (typeof errors['server'] === 'string') {
    return errors['server'];
  }
  const key = 'matDatepickerParse' in errors ? 'matDatepickerParse' : Object.keys(errors)[0];
  const detail = errors[key] as unknown;
  return typeof detail === 'string'
    ? detail
    : (MESSAGES[key]?.((detail ?? {}) as Record<string, unknown>) ?? 'Check this value.');
}

/**
 * Shows the server's messages next to their fields. They disappear when the field changes. Returns the messages
 * that belong to no field in the form, for the page to show.
 */
export function applyServerErrors(form: FormGroup, error: ApiError): string[] {
  const rest: string[] = [];
  for (const { field, message } of error.fieldErrors) {
    // The API writes list positions as items[0].name; Angular uses items.0.name.
    const control = field ? form.get(field.replace(/\[(\d+)]/g, '.$1')) : null;
    if (control) {
      control.setErrors({ ...control.errors, server: message });
      control.markAsTouched();
    } else {
      rest.push(message);
    }
  }
  return error.fieldErrors.length === 0 ? [error.message] : rest;
}

/** Shows every error and moves the focus to the first field that has one. */
export function showErrors(form: FormGroup, host: HTMLElement): void {
  form.markAllAsTouched();
  setTimeout(() =>
    host
      .querySelector<HTMLElement>(
        'input.ng-invalid, textarea.ng-invalid, mat-select.ng-invalid, .ng-invalid input',
      )
      ?.focus(),
  );
}

/** For a group with `from` and `to` dates. An empty end means open. */
export const dateOrder: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const from = group.get('from')?.value as Date | null;
  const to = group.get('to')?.value as Date | null;
  return from && to && to < from ? { dateOrder: true } : null;
};

/** For a group: the second control must repeat the first. */
export function sameValue(first: string, second: string): ValidatorFn {
  return (group) =>
    group.get(first)?.value === group.get(second)?.value ? null : { mismatch: true };
}
