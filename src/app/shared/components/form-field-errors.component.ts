import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl } from '@angular/forms';
import { map, startWith, switchMap } from 'rxjs';
import { firstError } from '../utils/forms';

/** The first error of a control, from the form or the server. Use it inside mat-error. */
@Component({
  selector: 'hrms-form-field-errors',
  template: `{{ message() }}`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormFieldErrorsComponent {
  readonly control = input.required<AbstractControl>();
  /** Replaces the standard text for an error, such as `{ required: 'Enter your username.' }`. */
  readonly messages = input<Record<string, string>>({});

  private readonly errors = toSignal(
    toObservable(this.control).pipe(
      switchMap((control) =>
        control.events.pipe(
          startWith(null),
          map(() => control.errors),
        ),
      ),
    ),
    { initialValue: null },
  );

  protected readonly message = computed(() => {
    const errors = this.errors();
    const own = Object.keys(errors ?? {}).find((key) => key in this.messages());
    return own && !errors?.['server'] ? this.messages()[own] : firstError(errors);
  });
}
