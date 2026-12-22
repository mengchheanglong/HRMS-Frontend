import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { LoadingLinesComponent } from './loading-lines.component';

/** Title, short fact and link. Each tile shows its own loading and error state. */
@Component({
  selector: 'hrms-home-tile',
  imports: [MatButtonModule, RouterLink, LoadingLinesComponent],
  template: `
    <section [attr.aria-label]="heading()">
      <h2>{{ heading() }}</h2>
      <div class="content">
        @if (failed()) {
          <p role="alert">This could not be loaded.</p>
          <button
            matButton
            type="button"
            [attr.aria-label]="'Retry ' + heading()"
            (click)="retry.emit()"
          >
            Retry
          </button>
        } @else if (loading()) {
          <hrms-loading-lines />
        } @else {
          <ng-content />
        }
      </div>
      @if (link(); as path) {
        <a [routerLink]="path">{{ linkLabel() }}</a>
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
    section {
      display: flex;
      flex-direction: column;
      height: 100%;
      padding: var(--hrms-space-4);
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: var(--mat-sys-corner-medium);
      overflow-wrap: anywhere;
    }
    h2 {
      margin: 0 0 var(--hrms-space-3);
      font: var(--mat-sys-title-medium);
    }
    .content {
      flex: 1;
      margin-bottom: var(--hrms-space-3);
    }
    p {
      margin: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeTileComponent {
  readonly heading = input.required<string>();
  readonly link = input<string>();
  readonly linkLabel = input('');
  readonly loading = input(false);
  readonly failed = input(false);
  readonly retry = output();
}
