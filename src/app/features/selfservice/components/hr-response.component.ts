import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { HrRequestResponse } from '../models/selfservice.model';

/** The outcome that HR gave. Every response carries the demonstration label. */
@Component({
  selector: 'hrms-hr-response',
  template: `
    <p class="label">Synthetic demonstration, not an official letter</p>
    @if (request().responseText; as text) {
      <p class="text">{{ text }}</p>
    }
    @if (request().file; as file) {
      <p>Response document: {{ file.fileName }}</p>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--hrms-space-2);
      padding: var(--hrms-space-3);
      border-left: 4px solid var(--mat-sys-primary);
      overflow-wrap: anywhere;
    }
    p {
      margin: 0;
    }
    .label {
      color: var(--mat-sys-on-surface-variant);
    }
    .text {
      white-space: pre-wrap;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HrResponseComponent {
  readonly request = input.required<HrRequestResponse>();
}
