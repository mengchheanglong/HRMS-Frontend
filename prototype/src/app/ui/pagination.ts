import { Component, computed, input, output } from "@angular/core";
import { LucideChevronLeft, LucideChevronRight, LucideDynamicIcon } from "@lucide/angular";
import { Btn } from "./button";

@Component({
  selector: "hr-pagination",
  imports: [Btn, LucideDynamicIcon],
  host: { class: "flex items-center justify-between gap-3 border-t px-4 py-3 text-sm", role: "navigation", "aria-label": "Pagination" },
  template: `
    <p class="text-muted-foreground" aria-live="polite">
      Showing <span class="font-medium text-foreground tabular-nums">{{ from() }}–{{ to() }}</span> of
      <span class="font-medium text-foreground tabular-nums">{{ total() }}</span> {{ noun() }}
    </p>
    <div class="flex items-center gap-2">
      <span class="hidden text-muted-foreground sm:inline">Page {{ page() }} of {{ pages() }}</span>
      <button hrBtn variant="outline" size="icon" (click)="pageChange.emit(page() - 1)" [disabled]="page() <= 1" aria-label="Previous page"><svg [lucideIcon]="Prev"></svg></button>
      <button hrBtn variant="outline" size="icon" (click)="pageChange.emit(page() + 1)" [disabled]="page() >= pages()" aria-label="Next page"><svg [lucideIcon]="Next"></svg></button>
    </div>
  `,
})
export class Pagination {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();
  readonly noun = input("results");
  readonly pageChange = output<number>();
  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  protected readonly from = computed(() => (this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1));
  protected readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.total()));
  protected readonly Prev = LucideChevronLeft;
  protected readonly Next = LucideChevronRight;
}
