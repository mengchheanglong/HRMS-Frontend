import { Component, Directive, ElementRef, input, model, viewChildren } from "@angular/core";

export interface TabDef {
  value: string;
  label: string;
  count?: number;
}

/**
 * Underlined tab strip (WAI-ARIA tabs, arrow keys move between tabs).
 * Pair each panel with <section hrTabPanel="value">.
 */
@Component({
  selector: "hr-tabs",
  host: { class: "block overflow-x-auto border-b" },
  template: `
    <div role="tablist" [attr.aria-label]="label()" class="flex h-10 items-stretch gap-5">
      @for (t of tabs(); track t.value; let i = $index) {
        <button
          #tab
          type="button"
          role="tab"
          [id]="'tab-' + t.value"
          [attr.aria-controls]="'panel-' + t.value"
          [attr.aria-selected]="value() === t.value"
          [tabIndex]="value() === t.value ? 0 : -1"
          (click)="value.set(t.value)"
          (keydown)="key($event, i)"
          class="relative inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-colors outline-none after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-foreground after:opacity-0 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-selected:text-foreground aria-selected:after:opacity-100"
        >
          {{ t.label }}
          @if (t.count !== undefined) {
            <span class="rounded-full bg-muted px-1.5 text-[11px] font-medium text-muted-foreground tabular-nums">{{ t.count }}</span>
          }
        </button>
      }
    </div>
  `,
})
export class Tabs {
  readonly tabs = input.required<TabDef[]>();
  readonly value = model.required<string>();
  readonly label = input("Sections");
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>("tab");

  protected key(e: KeyboardEvent, i: number) {
    const n = this.tabs().length;
    const next = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    this.value.set(this.tabs()[next].value);
    this.buttons()[next].nativeElement.focus();
  }
}

@Directive({
  selector: "[hrTabPanel]",
  host: { role: "tabpanel", "[id]": "'panel-' + hrTabPanel()", "[attr.aria-labelledby]": "'tab-' + hrTabPanel()", tabindex: "0", class: "block pt-4 outline-none" },
})
export class TabPanel {
  readonly hrTabPanel = input.required<string>();
}
