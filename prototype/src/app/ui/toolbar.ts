import { Component, input, model } from "@angular/core";
import { LucideDynamicIcon, LucideSearch } from "@lucide/angular";

/** Filter row above a table: search first, then selects. Children use `class="sm:w-48"`. */
@Component({
  selector: "hr-toolbar",
  host: { role: "search", class: "flex flex-col gap-2 border-b p-3 sm:flex-row sm:flex-wrap sm:items-center" },
  template: `<ng-content />`,
})
export class Toolbar {}

@Component({
  selector: "hr-search",
  imports: [LucideDynamicIcon],
  host: { class: "block min-w-0 sm:w-64" },
  template: `
    <label class="relative block">
      <span class="sr-only">{{ label() }}</span>
      <svg [lucideIcon]="Search" class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"></svg>
      <input
        type="search"
        [value]="value()"
        (input)="value.set($any($event.target).value)"
        [placeholder]="placeholder()"
        class="h-9 w-full min-w-0 rounded-lg border border-input bg-card pr-2.5 pl-8 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
      />
    </label>
  `,
})
export class SearchInput {
  readonly value = model.required<string>();
  readonly label = input.required<string>();
  readonly placeholder = input("");
  protected readonly Search = LucideSearch;
}
