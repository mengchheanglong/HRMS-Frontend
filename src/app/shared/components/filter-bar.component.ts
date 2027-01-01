import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, Router } from '@angular/router';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';

export type FilterValues = Record<string, string>;

/**
 * Keeps a form of text and select filters in the URL, so reload and back work. Put the fields inside the element.
 * Search text can hold a person's name, so it is never written to the URL.
 */
@Component({
  selector: 'hrms-filter-bar',
  imports: [MatButtonModule],
  template: `
    <div role="search" [attr.aria-label]="label()">
      <ng-content />
      <button matButton type="button" (click)="form().reset()">Clear filters</button>
    </div>
  `,
  styles: `
    div {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr));
      align-items: start;
      gap: var(--hrms-space-3);
      margin-bottom: var(--hrms-space-4);
      padding: 1rem 1rem 0;
      background: var(--mat-sys-surface);
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: var(--mat-sys-corner-medium);
    }
    button {
      justify-self: start;
      margin-bottom: 1rem;
      margin-top: var(--hrms-space-2);
      @media (max-width: 599px) {
        margin-top: -1rem;
        justify-self: end;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilterBarComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly form = input.required<FormGroup>();
  readonly label = input('Filters');
  /** Fields that stay out of the URL. */
  readonly privateFields = input<readonly string[]>(['q']);
  /** Emits the filled-in filters once at the start and after every change. Load page 0 then. */
  readonly filters = output<FilterValues>();

  ngOnInit(): void {
    const form = this.form();
    const query = this.route.snapshot.queryParamMap;
    for (const name of this.urlFields()) {
      if (query.has(name)) {
        form.get(name)?.setValue(query.get(name), { emitEvent: false });
      }
    }
    this.filters.emit(this.values());
    form.valueChanges
      .pipe(
        debounceTime(300),
        map(() => this.values()),
        distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((values) => {
        const queryParams = Object.fromEntries(
          this.urlFields().map((name) => [name, values[name] ?? null]),
        );
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { ...queryParams, page: null },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
        this.filters.emit(values);
      });
  }

  private urlFields(): string[] {
    return Object.keys(this.form().controls).filter((name) => !this.privateFields().includes(name));
  }

  private values(): FilterValues {
    return Object.fromEntries(
      Object.entries(this.form().getRawValue() as Record<string, unknown>)
        .map(([name, value]) => [name, String(value ?? '').trim()] as const)
        .filter(([, value]) => value !== ''),
    );
  }
}
