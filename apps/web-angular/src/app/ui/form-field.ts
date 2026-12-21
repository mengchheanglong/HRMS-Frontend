import { Component, input } from "@angular/core";

/** Visible label, optional hint and inline error for one form control (NFR-06). */
@Component({
  selector: "hr-field",
  host: { class: "flex flex-col gap-1.5" },
  template: `
    <label [attr.for]="fieldId()" class="flex items-center gap-1 text-sm leading-none font-medium select-none">
      {{ label() }}
      @if (required()) {
        <span class="text-error-fg" aria-hidden="true">*</span>
      } @else {
        <span class="text-xs font-normal text-muted-foreground">(optional)</span>
      }
    </label>
    <ng-content />
    @if (error()) {
      <p [id]="fieldId() + '-error'" role="alert" class="text-xs text-error-fg">{{ error() }}</p>
    } @else if (hint()) {
      <p [id]="fieldId() + '-hint'" class="text-xs text-muted-foreground">{{ hint() }}</p>
    }
  `,
})
export class FormField {
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  readonly required = input(false);
  readonly hint = input<string | undefined | null>(undefined);
  readonly error = input<string | undefined | null>(undefined);
}

@Component({
  selector: "hr-form-section",
  host: { class: "grid gap-x-8 gap-y-4 border-b px-5 py-6 last:border-b-0 lg:grid-cols-[16rem_1fr]" },
  template: `
    <div>
      <h2 class="text-sm font-semibold">{{ title() }}</h2>
      @if (description()) {
        <p class="mt-1 text-xs leading-relaxed text-muted-foreground">{{ description() }}</p>
      }
    </div>
    <div class="grid content-start gap-4 sm:grid-cols-2"><ng-content /></div>
  `,
})
export class FormSection {
  readonly title = input.required<string>();
  readonly description = input<string>();
}
