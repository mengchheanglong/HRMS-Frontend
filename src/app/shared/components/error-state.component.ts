import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ApiError } from '../models/api.model';

/** Shows why loading failed, with Retry. Accepts whatever the request threw. */
@Component({
  selector: 'hrms-error-state',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <div role="alert">
      <mat-icon>error_outline</mat-icon>
      <h2>{{ heading() }}</h2>
      <p>{{ message() }}</p>
      @if (requestId(); as id) {
        <p class="id">Request ID: {{ id }}</p>
      }
    </div>
    <button matButton="outlined" type="button" (click)="retry.emit()">Retry</button>
  `,
  styles: `
    :host {
      display: block;
      padding: var(--hrms-space-8) var(--hrms-space-4);
      text-align: center;
    }
    h2 {
      margin: var(--hrms-space-2) 0;
      font: var(--mat-sys-title-medium);
    }
    p {
      margin: 0 0 var(--hrms-space-4);
    }
    mat-icon,
    .id {
      color: var(--mat-sys-on-surface-variant);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorStateComponent {
  readonly error = input.required<unknown>();
  readonly heading = input('This could not be loaded');
  readonly retry = output();

  protected readonly message = computed(() => {
    const error = this.error();
    return error instanceof ApiError ? error.message : 'Something went wrong. Try again later.';
  });
  protected readonly requestId = computed(() => {
    const error = this.error();
    return error instanceof ApiError ? error.requestId : null;
  });
}
