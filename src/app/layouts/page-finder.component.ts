import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  DOCUMENT,
} from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { NavigationGroup } from '../core/config/navigation';

@Component({
  selector: 'hrms-page-finder',
  imports: [MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="field">
      <mat-icon>search</mat-icon>
      <input
        #field
        type="text"
        placeholder="Find a page…"
        aria-label="Find a page"
        autocomplete="off"
        spellcheck="false"
        role="combobox"
        aria-expanded="true"
        aria-controls="pages"
        aria-autocomplete="list"
        [attr.aria-activedescendant]="results().length ? 'page-' + active() : null"
        (input)="query.set(field.value); active.set(0)"
        (keydown.arrowdown)="move($event, 1)"
        (keydown.arrowup)="move($event, -1)"
        (keydown.enter)="choose(active())"
      />
      <button matIconButton type="button" aria-label="Close search" (click)="dialog.close()">
        <mat-icon>close</mat-icon>
      </button>
    </div>
    <div role="listbox" id="pages" aria-label="Matching pages">
      @for (item of results(); track item.path; let i = $index) {
        <div
          role="option"
          [id]="'page-' + i"
          [attr.aria-selected]="i === active()"
          (click)="choose(i)"
        >
          <mat-icon>{{ item.icon }}</mat-icon>
          <span
            >{{ item.label }}<small>{{ item.group }}</small></span
          >
          @if (i === active()) {
            <mat-icon>keyboard_return</mat-icon>
          }
        </div>
      }
    </div>
    @if (!results().length) {
      <p role="status">No matching pages. Try another name.</p>
    }
  `,
  styleUrl: './page-finder.component.scss',
})
export class PageFinderComponent {
  private readonly document = inject(DOCUMENT);
  protected readonly dialog = inject(MatDialogRef<PageFinderComponent, string>);
  private readonly groups = inject<readonly NavigationGroup[]>(MAT_DIALOG_DATA);
  protected readonly query = signal('');
  protected readonly active = signal(0);
  protected readonly results = computed(() => {
    const words = this.query().trim().toLowerCase().split(/\s+/);
    return this.groups
      .flatMap((group) => group.items.map((item) => ({ ...item, group: group.label })))
      .filter((item) =>
        words.every((word) => (item.label + ' ' + item.group).toLowerCase().includes(word)),
      );
  });
  protected move(event: Event, step: number): void {
    event.preventDefault();
    const count = this.results().length;
    if (!count) return;
    this.active.update((i) => (i + step + count) % count);
    this.document.getElementById('page-' + this.active())?.scrollIntoView({ block: 'nearest' });
  }
  protected choose(index: number): void {
    const item = this.results()[index];
    if (item) this.dialog.close(item.path);
  }
}
