import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { LoadingLinesComponent } from './loading-lines.component';

/** Title, short fact and link. Each tile shows its own loading and error state. */
@Component({
  selector: 'hrms-home-tile',
  imports: [MatButtonModule, MatIconModule, RouterLink, LoadingLinesComponent],
  template: `
    <section [attr.aria-label]="heading()">
      <header>
        <h2>{{ heading() }}</h2>
        @if (icon(); as name) {
          <mat-icon aria-hidden="true">{{ name }}</mat-icon>
        }
      </header>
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
      background: var(--mat-sys-surface);
      overflow-wrap: anywhere;
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 2.25rem;
      margin-bottom: var(--hrms-space-3);
    }
    h2 {
      margin: 0;
      font: var(--mat-sys-title-small);
      font-weight: 600;
    }
    mat-icon {
      box-sizing: content-box;
      width: 1.25rem;
      height: 1.25rem;
      padding: var(--hrms-space-2);
      border-radius: var(--mat-sys-corner-small);
      background: var(--mat-sys-primary-container);
      color: var(--mat-sys-on-primary-container);
      font-size: 1.25rem;
    }
    a {
      align-self: start;
      font-weight: 600;
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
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
  readonly icon = input('');
  readonly link = input<string>();
  readonly linkLabel = input('');
  readonly loading = input(false);
  readonly failed = input(false);
  readonly retry = output();
}
