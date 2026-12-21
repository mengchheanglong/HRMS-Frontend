import { Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { LucideArrowRight, LucideChevronRight, LucideDynamicIcon, LucideInbox, LucideLock, type LucideIcon } from "@lucide/angular";
import { Btn } from "./button";

export interface Crumb {
  label: string;
  href?: string;
}

/** Consistent page title block: breadcrumbs → title/description → actions. */
@Component({
  selector: "hr-page-header",
  imports: [RouterLink, LucideDynamicIcon],
  host: { class: "mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between" },
  template: `
    <div class="min-w-0">
      @if (breadcrumbs().length) {
        <nav aria-label="Breadcrumb" class="mb-2">
          <ol class="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
            @for (c of breadcrumbs(); track $index; let first = $first, last = $last) {
              <li class="flex items-center gap-1">
                @if (!first) {
                  <svg [lucideIcon]="Chevron" class="size-3"></svg>
                }
                @if (c.href) {
                  <a [routerLink]="c.href" class="rounded hover:text-foreground">{{ c.label }}</a>
                } @else {
                  <span [attr.aria-current]="last ? 'page' : null" [class.text-foreground]="last">{{ c.label }}</span>
                }
              </li>
            }
          </ol>
        </nav>
      }
      <h1 class="text-2xl font-semibold tracking-tight text-foreground">{{ title() }}</h1>
      <div class="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground empty:hidden"><ng-content select="[description]" /></div>
    </div>
    <div class="flex shrink-0 flex-wrap items-center gap-2 empty:hidden"><ng-content select="[actions]" /></div>
  `,
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly breadcrumbs = input<Crumb[]>([]);
  protected readonly Chevron = LucideChevronRight;
}

/** Bordered content section used across dashboards and detail pages. */
@Component({
  selector: "hr-panel",
  imports: [RouterLink, LucideDynamicIcon],
  host: { class: "flex flex-col rounded-xl border bg-card", role: "region", "[attr.aria-label]": "title()" },
  template: `
    <div class="flex items-start justify-between gap-3 border-b px-4 py-3">
      <div class="min-w-0">
        <h2 class="text-sm font-semibold">{{ title() }}</h2>
        @if (description()) {
          <p class="mt-0.5 text-xs text-muted-foreground">{{ description() }}</p>
        }
      </div>
      @if (actionLabel() && actionHref()) {
        <a [routerLink]="actionHref()" class="inline-flex shrink-0 items-center gap-1 rounded text-xs font-medium text-primary hover:underline">
          {{ actionLabel() }} <svg [lucideIcon]="Arrow" class="size-3"></svg>
        </a>
      }
    </div>
    <div class="flex-1" [class]="bodyClass()"><ng-content /></div>
  `,
})
export class Panel {
  readonly title = input.required<string>();
  readonly description = input<string>();
  readonly actionLabel = input<string>();
  readonly actionHref = input<string>();
  readonly bodyClass = input("p-4");
  protected readonly Arrow = LucideArrowRight;
}

@Component({
  selector: "hr-stat-card",
  imports: [LucideDynamicIcon],
  host: { class: "block rounded-xl border bg-card p-4" },
  template: `
    <div class="flex items-start justify-between gap-3">
      <p class="text-sm text-muted-foreground">{{ label() }}</p>
      <span class="inline-flex size-8 items-center justify-center rounded-lg bg-selected text-primary"><svg [lucideIcon]="icon()" class="size-4"></svg></span>
    </div>
    <p class="mt-2 text-[2rem] leading-none font-semibold tracking-tight tabular-nums">{{ value() }}</p>
    <p class="mt-2 text-xs text-muted-foreground empty:hidden">{{ hint() }}<ng-content /></p>
  `,
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly icon = input.required<LucideIcon>();
  readonly hint = input<string>("");
}

@Component({
  selector: "hr-empty",
  imports: [LucideDynamicIcon],
  host: { class: "flex flex-col items-center justify-center px-6 py-12 text-center" },
  template: `
    <span class="mb-3 inline-flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground"><svg [lucideIcon]="icon()" class="size-5"></svg></span>
    <p class="text-sm font-medium">{{ title() }}</p>
    @if (description()) {
      <p class="mt-1 max-w-sm text-sm text-muted-foreground">{{ description() }}</p>
    }
    <div class="mt-4 empty:hidden"><ng-content /></div>
  `,
})
export class EmptyState {
  readonly title = input.required<string>();
  readonly description = input<string>();
  readonly icon = input<LucideIcon>(LucideInbox);
}

/** Shown when the current (demo) role is not permitted to view a screen. */
@Component({
  selector: "hr-forbidden",
  imports: [EmptyState, RouterLink, Btn],
  host: { class: "block rounded-xl border bg-card" },
  template: `
    <hr-empty [icon]="Lock" title="You don't have access to this page" [description]="description()">
      <a hrBtn variant="outline" routerLink="/dashboard">Back to overview</a>
    </hr-empty>
  `,
})
export class ForbiddenState {
  readonly description = input("Your current role does not include this screen. In the real system, access is enforced by the server.");
  protected readonly Lock = LucideLock;
}

/** Neutral loading placeholder. */
@Component({ selector: "hr-skeleton", host: { class: "block animate-pulse rounded-md bg-muted", "aria-hidden": "true" }, template: `` })
export class Skeleton {}
