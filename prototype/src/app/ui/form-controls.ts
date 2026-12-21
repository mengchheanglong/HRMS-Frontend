import { Component, Directive, input, model } from "@angular/core";
import { LucideChevronDown, LucideDynamicIcon } from "@lucide/angular";

const control =
  "w-full min-w-0 rounded-lg border border-input bg-card px-2.5 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm";

@Directive({ selector: "input[hrInput]", host: { class: `${control} h-9 py-1` } })
export class HrInput {}

@Directive({ selector: "textarea[hrInput]", host: { class: `${control} min-h-16 py-2` } })
export class HrTextarea {}

/** Native select styled like the inputs; works with formControlName and ngModel. */
@Directive({ selector: "select[hrInput]", host: { class: `${control} hr-select-chevron h-9 appearance-none truncate pr-8` } })
export class HrNativeSelect {}

export interface Option {
  value: string;
  label: string;
}

/**
 * Labelled single select. A native <select> keeps keyboard, screen reader and
 * mobile picker behaviour for free; it is styled to match the inputs.
 */
@Component({
  selector: "hr-select",
  imports: [LucideDynamicIcon],
  template: `
    <div class="relative">
      <select
        [id]="selectId()"
        [attr.aria-label]="label()"
        [attr.aria-invalid]="invalid() || null"
        [disabled]="disabled()"
        [value]="value()"
        (change)="value.set($any($event.target).value)"
        class="h-9 w-full appearance-none truncate rounded-lg border border-input bg-card pr-8 pl-2.5 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"
      >
        @for (o of options(); track o.value) {
          <option [value]="o.value" [selected]="o.value === value()">{{ o.label }}</option>
        }
      </select>
      <svg [lucideIcon]="Chevron" class="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"></svg>
    </div>
  `,
})
export class HrSelect {
  readonly label = input.required<string>();
  readonly options = input.required<Option[]>();
  readonly value = model.required<string>();
  readonly selectId = input<string | null>(null);
  readonly invalid = input(false);
  readonly disabled = input(false);
  protected readonly Chevron = LucideChevronDown;
}
