import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NOT_SET } from '../pipes/display.pipes';

/** Shows a value, or a dash that screen readers announce as "Not set". */
@Component({
  selector: 'hrms-value',
  template: `
    @if (isSet()) {
      {{ text() }}
    } @else {
      <span aria-hidden="true">{{ dash }}</span>
      <span class="cdk-visually-hidden">Not set</span>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ValueComponent {
  /** Accepts the result of the display pipes, such as `row.pay | hrmsMoney`. */
  readonly text = input.required<string | number | null | undefined>();

  protected readonly dash = NOT_SET;
  protected readonly isSet = computed(() => {
    const text = this.text();
    return text !== null && text !== undefined && text !== '' && text !== NOT_SET;
  });
}
