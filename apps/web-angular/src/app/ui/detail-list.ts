import { Component, input } from "@angular/core";
import { formatDate } from "@/lib/format";

/** <dl hrDetailList> with <div hrDetail label="…">value</div> rows. */
// Attribute selectors keep <dl>/<div>/<dt>/<dd> as real elements, which a <dl> requires.
@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: "dl[hrDetailList]", host: { class: "divide-y text-sm" }, template: `<ng-content />` })
export class DetailList {}

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: "div[hrDetail]",
  host: { class: "grid grid-cols-[9rem_1fr] gap-3 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[11rem_1fr]" },
  template: `<dt class="text-muted-foreground">{{ label() }}</dt><dd class="min-w-0 break-words"><ng-content /></dd>`,
})
export class DetailItem {
  readonly label = input.required<string>();
}

export interface TimelineItem {
  key: string;
  date: string;
  title: string;
  detail?: string;
  current?: boolean;
}

/** Vertical history list; newest first. History is never edited in place. */
@Component({
  selector: "hr-timeline",
  template: `
    @if (items().length === 0) {
      <p class="text-sm text-muted-foreground">No history yet.</p>
    } @else {
      <ol class="relative flex flex-col gap-4">
        @for (item of items(); track item.key; let last = $last) {
          <li class="relative grid grid-cols-[1rem_1fr] gap-3">
            <span class="relative flex justify-center" aria-hidden="true">
              <span class="mt-1.5 size-2.5 rounded-full border-2" [class]="item.current ? 'border-primary bg-primary' : 'border-slate-300 bg-card'"></span>
              @if (!last) {
                <span class="absolute top-5 -bottom-4 w-px bg-border"></span>
              }
            </span>
            <div>
              <p class="text-sm font-medium">
                {{ item.title }}
                @if (item.current) {
                  <span class="ml-2 text-xs font-normal text-primary">Current</span>
                }
              </p>
              <p class="text-xs text-muted-foreground">
                <time [attr.datetime]="item.date">{{ fmt(item.date) }}</time>
                @if (item.detail) {
                  · {{ item.detail }}
                }
              </p>
            </div>
          </li>
        }
      </ol>
    }
  `,
})
export class Timeline {
  readonly items = input.required<TimelineItem[]>();
  protected readonly fmt = (d: string) => formatDate(d);
}
