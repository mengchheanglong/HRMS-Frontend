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
        <mat-icon aria-hidden="true">{{ icon() }}</mat-icon>
        <h2>{{ heading() }}</h2>
        @if (summary() && !loading() && !failed()) {
          <span>{{ summary() }}</span>
        }
        <a [routerLink]="link()" [attr.aria-label]="linkLabel()">
          {{ action() }}<mat-icon aria-hidden="true">arrow_forward</mat-icon>
        </a>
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
    </section>
  `,
  styleUrl: './home-tile.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeTileComponent {
  readonly heading = input.required<string>();
  readonly icon = input('');
  readonly link = input<string>();
  readonly linkLabel = input('');
  readonly summary = input('');
  readonly action = input('View all');
  readonly loading = input(false);
  readonly failed = input(false);
  readonly retry = output();
}
