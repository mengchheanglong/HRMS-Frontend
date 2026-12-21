import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from "@angular/cdk/menu";
import type { ConnectedPosition } from "@angular/cdk/overlay";
import { Component, computed, inject } from "@angular/core";
import { Router } from "@angular/router";
import { LucideCheck, LucideChevronsUpDown, LucideDynamicIcon, LucideFlaskConical } from "@lucide/angular";
import { roleMeta, roles } from "@/lib/navigation";
import { DemoSession } from "@/lib/session";
import type { RoleId } from "@/lib/types";

export const menuPanel = "z-50 min-w-32 rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 animate-fade-in";
export const menuItem =
  "relative flex w-full cursor-default items-center gap-1.5 rounded-md px-1.5 py-1.5 text-left text-sm outline-hidden select-none hover:bg-accent focus:bg-accent aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:shrink-0";
export const alignEnd: ConnectedPosition[] = [{ originX: "end", originY: "bottom", overlayX: "end", overlayY: "top", offsetY: 6 }];

/**
 * DEMO ONLY: switches the previewed workspace. Clearly labelled as mock
 * authorization so it is never mistaken for real sign-in or permissions.
 */
@Component({
  selector: "hr-role-switcher",
  imports: [CdkMenuTrigger, CdkMenu, CdkMenuItem, LucideDynamicIcon],
  template: `
    <button
      type="button"
      [cdkMenuTriggerFor]="menu"
      [cdkMenuPosition]="alignEnd"
      class="inline-flex h-8 items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-card px-2.5 text-xs font-medium text-slate-700 hover:bg-muted"
      [attr.aria-label]="'Demo role: ' + current().label + '. Change demo role'"
    >
      <svg [lucideIcon]="Flask" class="size-3.5 text-muted-foreground"></svg>
      <span class="hidden text-muted-foreground sm:inline">Demo role:</span>
      <span>{{ current().label }}</span>
      <svg [lucideIcon]="Updown" class="size-3.5 text-muted-foreground"></svg>
    </button>
    <ng-template #menu>
      <div cdkMenu class="w-64" [class]="menuPanel">
        <p class="px-1.5 py-1 text-xs leading-snug text-muted-foreground">Mock authorization for preview only. Real access is enforced by the server.</p>
        <div class="-mx-1 my-1 h-px bg-border"></div>
        @for (r of roles; track r.id) {
          <button cdkMenuItem type="button" [class]="menuItem" (cdkMenuItemTriggered)="pick(r.id)">
            <span class="flex-1">{{ r.label }}</span>
            @if (r.id === session.role()) {
              <svg [lucideIcon]="Check" class="size-4 text-primary" aria-label="Current role"></svg>
            }
          </button>
        }
      </div>
    </ng-template>
  `,
})
export class RoleSwitcher {
  protected readonly session = inject(DemoSession);
  private readonly router = inject(Router);
  protected readonly roles = roles;
  protected readonly current = computed(() => roleMeta(this.session.role()));
  protected readonly alignEnd = alignEnd;
  protected readonly menuPanel = menuPanel;
  protected readonly menuItem = menuItem;
  protected readonly Flask = LucideFlaskConical;
  protected readonly Updown = LucideChevronsUpDown;
  protected readonly Check = LucideCheck;

  protected pick(role: RoleId) {
    this.session.setRole(role);
    this.router.navigateByUrl("/dashboard");
  }
}
