import { Component, computed, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { fullName } from "@/lib/format";
import { navigation, roleMeta } from "@/lib/navigation";
import { DemoSession } from "@/lib/session";
import type { RoleId } from "@/lib/types";
import { DemoTag } from "@/ui/badges";
import { PageHeader } from "@/ui/layout-blocks";
import { HrDashboard } from "./hr-dashboard";

const FOCUS: Record<Exclude<RoleId, "hr_admin">, string[]> = {
  manager: ["Department headcount and attendance", "Requests assigned to you", "Review tasks", "No salary information"],
  employee: ["Today's check-in and check-out", "Your leave balance and requests", "Your finalized payslips", "Tasks and announcements"],
  payroll: ["Selected pay period and currency", "Draft validation issues", "Workflow progress and payment status", "Totals kept separate by currency"],
  system_admin: ["Account statuses", "Role assignments", "Recent permitted audit events", "No salary or private HR documents"],
  management: ["Aggregate headcount and attendance", "Turnover, recruitment and training trends", "Payroll only with a separate permission"],
};

/** Role-aware dashboard entry point. Other roles' dashboards are stage 3. */
@Component({
  selector: "hr-dashboard-page",
  imports: [HrDashboard, PageHeader, DemoTag, RouterLink],
  template: `
    @if (session.role() === "hr_admin") {
      <hr-hr-dashboard />
    } @else {
      <hr-page-header [title]="meta().workspace" [breadcrumbs]="[{ label: 'Overview' }, { label: meta().workspace }]">
        <ng-container description>
          <span>Signed in as {{ name() }} · {{ session.person().position }}</span>
          <hr-demo-tag text="Mock role" />
        </ng-container>
      </hr-page-header>
      <div class="grid gap-4 lg:grid-cols-3">
        <section class="rounded-xl border border-dashed bg-card p-5 lg:col-span-2">
          <h2 class="text-sm font-semibold">This dashboard is planned for stage 3</h2>
          <p class="mt-1 text-sm text-muted-foreground">The shell and navigation already reflect this role. The dashboard will focus on:</p>
          <ul class="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
            @for (f of focus(); track f) {
              <li>{{ f }}</li>
            }
          </ul>
        </section>
        <section class="rounded-xl border bg-card p-5">
          <h2 class="text-sm font-semibold">Screens in this workspace</h2>
          <ul class="mt-3 space-y-1.5 text-sm">
            @for (l of links(); track l.href) {
              <li><a [routerLink]="l.href" class="text-primary hover:underline">{{ l.label }}</a></li>
            }
          </ul>
        </section>
      </div>
    }
  `,
})
export class DashboardPage {
  protected readonly session = inject(DemoSession);
  protected readonly meta = computed(() => roleMeta(this.session.role()));
  protected readonly name = computed(() => fullName(this.session.person()));
  protected readonly focus = computed(() => {
    const r = this.session.role();
    return r === "hr_admin" ? [] : FOCUS[r];
  });
  protected readonly links = computed(() =>
    navigation[this.session.role()].flatMap((g) => g.items).filter((i) => i.href !== "/dashboard"),
  );
}
