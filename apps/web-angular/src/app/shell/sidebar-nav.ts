import { Component, computed, inject, input, output } from "@angular/core";
import { RouterLink, RouterLinkActive } from "@angular/router";
import { LucideDynamicIcon } from "@lucide/angular";
import { navigation } from "@/lib/navigation";
import { DemoSession } from "@/lib/session";

/** Role-scoped navigation list, shared by the desktop sidebar, rail and mobile drawer. */
@Component({
  selector: "hr-sidebar-nav",
  imports: [RouterLink, RouterLinkActive, LucideDynamicIcon],
  template: `
    <nav aria-label="Main" class="flex flex-col gap-5">
      @for (group of groups(); track $index) {
        <div>
          @if (group.label) {
            @if (collapsed()) {
              <div class="mx-auto mb-2 h-px w-6 bg-border" aria-hidden="true"></div>
            } @else {
              <p class="mb-1.5 px-3 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{{ group.label }}</p>
            }
          }
          <ul class="flex flex-col gap-0.5">
            @for (item of group.items; track item.href) {
              <li class="group/item relative">
                <a
                  [routerLink]="item.href"
                  routerLinkActive="bg-selected font-medium !text-primary"
                  [routerLinkActiveOptions]="{ exact: item.href === '/dashboard' }"
                  ariaCurrentWhenActive="page"
                  (click)="navigate.emit()"
                  [attr.aria-label]="collapsed() ? item.label : null"
                  class="flex h-9 items-center gap-3 rounded-lg text-sm text-slate-600 transition-colors hover:bg-muted hover:text-foreground"
                  [class]="collapsed() ? 'justify-center px-0' : 'px-3'"
                >
                  <svg [lucideIcon]="item.icon" class="size-[18px] shrink-0"></svg>
                  @if (!collapsed()) {
                    <span class="truncate">{{ item.label }}</span>
                  }
                </a>
                @if (collapsed()) {
                  <!-- Visual tooltip for the icon rail; the link itself carries the accessible name. -->
                  <span
                    aria-hidden="true"
                    class="pointer-events-none absolute top-1/2 left-full z-50 ml-2 hidden -translate-y-1/2 rounded-md bg-foreground px-2.5 py-1 text-xs whitespace-nowrap text-background group-focus-within/item:block group-hover/item:block"
                    >{{ item.label }}</span
                  >
                }
              </li>
            }
          </ul>
        </div>
      }
    </nav>
  `,
})
export class SidebarNav {
  readonly collapsed = input(false);
  readonly navigate = output<void>();
  private readonly session = inject(DemoSession);
  protected readonly groups = computed(() => navigation[this.session.role()]);
}
