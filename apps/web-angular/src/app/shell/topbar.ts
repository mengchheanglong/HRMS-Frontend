import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from "@angular/cdk/menu";
import { Component, computed, inject, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import {
  LucideBell,
  LucideChevronDown,
  LucideCircleUser,
  LucideDynamicIcon,
  LucideLogOut,
  LucideMenu,
  LucidePanelLeftClose,
  LucidePanelLeftOpen,
} from "@lucide/angular";
import { fullName } from "@/lib/format";
import { roleMeta } from "@/lib/navigation";
import { DemoSession } from "@/lib/session";
import { unreadNotificationCount } from "@/mocks/fixtures";
import { EmployeeAvatar } from "@/ui/avatar";
import { Btn } from "@/ui/button";
import { alignEnd, menuItem, menuPanel, RoleSwitcher } from "./role-switcher";

@Component({
  selector: "hr-topbar",
  imports: [Btn, RouterLink, RoleSwitcher, EmployeeAvatar, CdkMenuTrigger, CdkMenu, CdkMenuItem, LucideDynamicIcon],
  host: { class: "sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b bg-card/90 px-4 backdrop-blur sm:px-6" },
  template: `
    <button hrBtn variant="ghost" size="icon" class="md:hidden" (click)="openMobileNav.emit()" aria-label="Open navigation"><svg [lucideIcon]="Menu" class="size-5"></svg></button>
    <button
      hrBtn
      variant="ghost"
      size="icon"
      class="hidden lg:inline-flex"
      (click)="toggleCollapsed.emit()"
      [attr.aria-label]="collapsed() ? 'Expand sidebar' : 'Collapse sidebar'"
      [attr.aria-pressed]="collapsed()"
    >
      <svg [lucideIcon]="collapsed() ? Open : Close" class="size-[18px]"></svg>
    </button>
    <p class="hidden text-sm text-muted-foreground sm:block">{{ meta().workspace }}</p>

    <div class="ml-auto flex items-center gap-1.5 sm:gap-2">
      <hr-role-switcher />
      <a
        routerLink="/notifications"
        class="relative inline-flex size-9 items-center justify-center rounded-lg text-slate-600 hover:bg-muted hover:text-foreground"
        [attr.aria-label]="'Notifications, ' + unread + ' unread'"
      >
        <svg [lucideIcon]="Bell" class="size-[18px]"></svg>
        <span class="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">{{ unread }}</span>
      </a>
      <button
        type="button"
        [cdkMenuTriggerFor]="account"
        [cdkMenuPosition]="alignEnd"
        class="flex items-center gap-2 rounded-lg py-1 pr-1.5 pl-1 hover:bg-muted"
        [attr.aria-label]="'Account menu for ' + name()"
      >
        <hr-avatar [person]="session.person()" />
        <span class="hidden text-left leading-tight lg:block">
          <span class="block text-sm font-medium">{{ name() }}</span>
          <span class="block text-xs text-muted-foreground">{{ meta().label }}</span>
        </span>
        <svg [lucideIcon]="Down" class="hidden size-4 text-muted-foreground lg:block"></svg>
      </button>
      <ng-template #account>
        <div cdkMenu class="w-60" [class]="menuPanel">
          <div class="px-1.5 py-1">
            <span class="block text-sm font-medium">{{ name() }}</span>
            <span class="block text-xs text-muted-foreground">{{ session.person().position }}</span>
          </div>
          <div class="-mx-1 my-1 h-px bg-border"></div>
          <a cdkMenuItem routerLink="/me/profile" [class]="menuItem"><svg [lucideIcon]="User" class="size-4"></svg> My profile</a>
          <button cdkMenuItem type="button" [cdkMenuItemDisabled]="true" aria-disabled="true" [class]="menuItem">
            <svg [lucideIcon]="LogOut" class="size-4"></svg>
            <span class="flex-1">Sign out</span>
            <span class="text-[11px] text-muted-foreground">Not connected</span>
          </button>
        </div>
      </ng-template>
    </div>
  `,
})
export class Topbar {
  readonly collapsed = input(false);
  readonly toggleCollapsed = output<void>();
  readonly openMobileNav = output<void>();
  protected readonly session = inject(DemoSession);
  protected readonly meta = computed(() => roleMeta(this.session.role()));
  protected readonly name = computed(() => fullName(this.session.person()));
  protected readonly unread = unreadNotificationCount;
  protected readonly alignEnd = alignEnd;
  protected readonly menuPanel = menuPanel;
  protected readonly menuItem = menuItem;
  protected readonly Menu = LucideMenu;
  protected readonly Open = LucidePanelLeftOpen;
  protected readonly Close = LucidePanelLeftClose;
  protected readonly Bell = LucideBell;
  protected readonly Down = LucideChevronDown;
  protected readonly User = LucideCircleUser;
  protected readonly LogOut = LucideLogOut;
}
