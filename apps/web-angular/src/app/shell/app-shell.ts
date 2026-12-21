import { Component, DestroyRef, inject, signal } from "@angular/core";
import { NavigationEnd, Router, RouterOutlet } from "@angular/router";
import { HrDialog } from "@/ui/dialog";
import { SidebarNav } from "./sidebar-nav";
import { Topbar } from "./topbar";
import { Wordmark } from "./wordmark";

/**
 * Shared application shell: 236px sidebar on desktop (collapsible to an icon
 * rail), icon rail on medium widths, drawer navigation on mobile.
 */
@Component({
  selector: "hr-app-shell",
  imports: [RouterOutlet, SidebarNav, Topbar, Wordmark, HrDialog],
  host: { class: "flex min-h-dvh bg-background" },
  template: `
    <a
      href="#main"
      (click)="$event.preventDefault(); focusMain()"
      class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >Skip to content</a
    >

    <aside class="sticky top-0 hidden h-dvh w-16 shrink-0 flex-col border-r bg-sidebar md:flex" [class]="collapsed() ? 'lg:w-16' : 'lg:w-[236px]'">
      <div class="flex h-16 items-center border-b px-3" [class]="collapsed() ? '' : 'lg:px-5'">
        <hr-wordmark [compact]="true" class="mx-auto" [class]="collapsed() ? '' : 'lg:hidden'" />
        @if (!collapsed()) {
          <hr-wordmark class="hidden lg:flex" />
        }
      </div>
      <div class="flex-1 overflow-y-auto px-2.5 py-4">
        <!-- Medium widths always show the rail; large widths follow the toggle. -->
        <div class="lg:hidden"><hr-sidebar-nav [collapsed]="true" /></div>
        <div class="hidden lg:block"><hr-sidebar-nav [collapsed]="collapsed()" /></div>
      </div>
      @if (!collapsed()) {
        <p class="hidden border-t px-5 py-3 text-[11px] leading-snug text-muted-foreground lg:block">Prototype · fictional data only</p>
      }
    </aside>

    @if (mobileOpen()) {
      <hr-dialog kind="sheet-left" labelledBy="mobile-nav-title" (closed)="mobileOpen.set(false)">
        <div class="flex h-16 shrink-0 items-center border-b px-5">
          <h2 id="mobile-nav-title" class="sr-only">Navigation</h2>
          <hr-wordmark />
        </div>
        <div class="flex-1 overflow-y-auto px-2.5 py-4"><hr-sidebar-nav (navigate)="mobileOpen.set(false)" /></div>
      </hr-dialog>
    }

    <div class="flex min-w-0 flex-1 flex-col">
      <hr-topbar [collapsed]="collapsed()" (toggleCollapsed)="collapsed.set(!collapsed())" (openMobileNav)="mobileOpen.set(true)" />
      <main id="main" tabindex="-1" class="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 outline-none sm:px-7 sm:py-8">
        <router-outlet />
      </main>
    </div>
  `,
})
export class AppShell {
  protected readonly collapsed = signal(false);
  protected readonly mobileOpen = signal(false);

  constructor() {
    // Scroll to top when the path changes, but not when only filters (query params) change.
    const router = inject(Router);
    let lastPath = "";
    const sub = router.events.subscribe((e) => {
      if (!(e instanceof NavigationEnd)) return;
      const path = e.urlAfterRedirects.split(/[?#]/)[0];
      if (path !== lastPath) window.scrollTo({ top: 0 });
      lastPath = path;
    });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }
  protected focusMain() {
    document.getElementById("main")?.focus();
  }
}
