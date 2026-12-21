import { Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { Router, NavigationEnd } from "@angular/router";
import { filter, map } from "rxjs";
import { LucideConstruction, LucideDynamicIcon } from "@lucide/angular";
import { plannedModules } from "@/lib/planned-modules";
import { Guarded } from "@/shell/guard";
import { PageHeader } from "@/ui/layout-blocks";
import { NotFoundPage } from "./not-found";

/** Honest placeholder for screens scheduled in a later stage; unknown paths show 404. */
@Component({
  selector: "hr-planned-screen",
  imports: [PageHeader, Guarded, NotFoundPage, LucideDynamicIcon],
  template: `
    @if (module(); as m) {
      <hr-guarded [path]="path()" [title]="m.title">
        <hr-page-header [title]="m.title"><span description>{{ m.description }}</span></hr-page-header>
        <div class="rounded-xl border border-dashed bg-card px-6 py-12 text-center">
          <span class="mx-auto mb-3 inline-flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground"><svg [lucideIcon]="Icon" class="size-5"></svg></span>
          <p class="text-sm font-medium">This screen is planned for stage {{ m.stage }}</p>
          <p class="mx-auto mt-1 max-w-md text-sm text-muted-foreground">It will use the same shell, table and form components as the employee directory. Nothing on this page is connected yet.</p>
          <ul class="mt-4 flex flex-wrap justify-center gap-1.5" aria-label="Requirements covered">
            @for (id of m.srs; track id) {
              <li class="rounded-md border bg-background px-2 py-0.5 font-mono text-[11px] text-muted-foreground">{{ id }}</li>
            }
          </ul>
        </div>
      </hr-guarded>
    } @else {
      <hr-not-found [embedded]="true" />
    }
  `,
})
export class PlannedScreen {
  private readonly router = inject(Router);
  protected readonly path = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.current()),
    ),
    { initialValue: this.current() },
  );
  protected readonly module = computed(() => plannedModules[this.path()]);
  protected readonly Icon = LucideConstruction;
  private current() {
    return this.router.url.split(/[?#]/)[0];
  }
}
