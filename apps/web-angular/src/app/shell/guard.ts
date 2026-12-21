import { Component, computed, inject, input } from "@angular/core";
import { roleCanSee } from "@/lib/navigation";
import { DemoSession } from "@/lib/session";
import { ForbiddenState, PageHeader } from "@/ui/layout-blocks";

/** Shows the forbidden state when the current demo role's navigation excludes the path. */
@Component({
  selector: "hr-guarded",
  imports: [PageHeader, ForbiddenState],
  host: { class: "contents" },
  template: `
    @if (allowed()) {
      <ng-content />
    } @else {
      <hr-page-header [title]="title()" />
      <hr-forbidden />
    }
  `,
})
export class Guarded {
  readonly path = input.required<string>();
  readonly title = input.required<string>();
  private readonly session = inject(DemoSession);
  protected readonly allowed = computed(() => roleCanSee(this.session.role(), this.path()));
}
