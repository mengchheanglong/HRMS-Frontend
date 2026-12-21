import { Component, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { PeopleData } from "@/data/people";
import { formatDate, fullName } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import { formatDays } from "@/lib/time";
import { balanceStore, leaveStore, leaveTypeStore, overtimeStore } from "@/mocks/time";
import { Guarded } from "@/shell/guard";
import { PersonCell } from "@/ui/avatar";
import { DemoTag, RequestStatus } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { ReasonDialog } from "@/ui/dialog";
import { EmptyState, PageHeader } from "@/ui/layout-blocks";
import { ToastService } from "@/ui/toast";
import { balanceFor, TimeActions } from "@/features/time/time-actions";
import { availableDays, pendingDays } from "@/features/time/time-rules";
import { attempt, dateRange } from "@/features/time/time-shared";
import { hours } from "@/features/time/overtime-page";

interface QueueItem {
  id: string;
  kind: "leave" | "overtime";
  employeeId: string;
  title: string;
  detail: string;
  note?: string;
  reason: string;
  submittedDate: string;
}

/** Manager approvals: leave and overtime assigned to the signed-in approver (LV-05, ATT-06). */
@Component({
  selector: "hr-approvals-page",
  imports: [Guarded, PageHeader, DemoTag, PersonCell, RequestStatus, Btn, ReasonDialog, EmptyState, RouterLink],
  template: `
    <hr-guarded path="/approvals" title="Approvals">
      <hr-page-header title="Approvals" [breadcrumbs]="[{ label: 'Department' }, { label: 'Approvals' }]">
        <ng-container description><span>Leave and overtime assigned to you. You can't decide your own requests.</span><hr-demo-tag /></ng-container>
      </hr-page-header>

      <section class="card" aria-labelledby="queue-title">
        <h2 id="queue-title" class="border-b px-4 py-3 text-sm font-semibold">Waiting for you <span class="ml-1 font-normal text-muted-foreground">{{ queue().length }}</span></h2>
        @if (queue().length === 0) {
          <hr-empty title="You're all caught up" description="New requests assigned to you will appear here." />
        } @else {
          <ul class="divide-y">
            @for (q of queue(); track q.id) {
              <li class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <hr-person class="sm:w-56" [employee]="person(q.employeeId)" [sub]="q.kind === 'leave' ? 'Leave · ' + q.id : 'Overtime · ' + q.id" />
                <div class="min-w-0 flex-1 text-sm">
                  <p class="font-medium">{{ q.title }}</p>
                  <p class="text-muted-foreground">{{ q.detail }}</p>
                  <p class="mt-0.5 text-xs text-muted-foreground">"{{ q.reason }}" · submitted {{ formatDate(q.submittedDate) }}</p>
                  @if (q.note) {
                    <p class="mt-0.5 text-xs" [class]="q.note.startsWith('Exceeds') ? 'text-destructive' : 'text-muted-foreground'">{{ q.note }}</p>
                  }
                </div>
                <div class="flex gap-2">
                  <button hrBtn variant="outline" (click)="rejecting.set(q)" [attr.aria-label]="'Reject ' + q.id">Reject</button>
                  <button hrBtn (click)="approve(q)" [attr.aria-label]="'Approve ' + q.id">Approve</button>
                </div>
              </li>
            }
          </ul>
        }
      </section>

      <section class="card mt-4" aria-labelledby="decided-title">
        <h2 id="decided-title" class="border-b px-4 py-3 text-sm font-semibold">Decided by you</h2>
        @if (decided().length === 0) {
          <p class="px-4 py-6 text-sm text-muted-foreground">No decisions yet.</p>
        } @else {
          <ul class="divide-y text-sm">
            @for (d of decided(); track d.id) {
              <li class="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
                <span class="font-mono text-xs text-muted-foreground">{{ d.id }}</span>
                <span class="font-medium">{{ d.name }}</span>
                <span class="text-muted-foreground">{{ d.summary }}</span>
                <span class="ml-auto flex items-center gap-2"><hr-request-status [status]="d.status" /><span class="text-xs text-muted-foreground">{{ formatDate(d.date) }}</span></span>
              </li>
            }
          </ul>
        }
      </section>
      <p class="mt-2 text-xs text-muted-foreground">Full details are on the <a routerLink="/time/leave" class="underline">leave calendar</a>.</p>

      @if (rejecting(); as q) {
        <hr-reason-dialog [title]="'Reject ' + (q.kind === 'leave' ? 'leave' : 'overtime')" description="The employee will see this reason." submitLabel="Reject request" [destructive]="true" [reasonRequired]="true" (confirmed)="reject(q, $event)" (closed)="rejecting.set(null)" />
      }
    </hr-guarded>
  `,
})
export class ApprovalsPage {
  private readonly people = inject(PeopleData);
  private readonly session = inject(DemoSession);
  private readonly actions = inject(TimeActions);
  private readonly toast = inject(ToastService);
  protected readonly formatDate = formatDate;
  protected readonly rejecting = signal<QueueItem | null>(null);

  protected person(id: string) {
    return this.people.lookup(id);
  }

  protected readonly queue = computed<QueueItem[]>(() => {
    this.session.role();
    const types = leaveTypeStore.state();
    const balances = balanceStore.state();
    const requests = leaveStore.state();
    const leave = requests
      .filter((l) => l.status === "pending" && this.actions.canDecide(l).allowed)
      .map((l): QueueItem => {
        const t = types.find((x) => x.id === l.typeId);
        let note: string | undefined;
        if (t && t.paid && t.entitlementDays !== null) {
          const b = balanceFor(l.employeeId, l.typeId, balances) ?? { entitled: t.entitlementDays, used: 0, adjustments: [] };
          const left = availableDays(b, pendingDays(requests, l.employeeId, l.typeId, l.id));
          note = l.days > left ? `Exceeds the balance: ${formatDays(left)} left` : `${formatDays(left - l.days)} left after this request`;
        }
        return { id: l.id, kind: "leave", employeeId: l.employeeId, title: `${t?.name ?? l.typeId} · ${formatDays(l.days)}`, detail: dateRange(l.start, l.end, l.halfDay), note, reason: l.reason, submittedDate: l.submittedDate };
      });
    const overtime = overtimeStore
      .state()
      .filter((o) => o.status === "pending" && this.actions.canDecide(o).allowed)
      .map((o): QueueItem => ({ id: o.id, kind: "overtime", employeeId: o.employeeId, title: `Overtime · ${hours(o.hours)}`, detail: formatDate(o.date, "long"), reason: o.reason, submittedDate: o.submittedDate }));
    return [...leave, ...overtime].sort((a, b) => a.submittedDate.localeCompare(b.submittedDate));
  });

  protected readonly decided = computed(() => {
    const me = this.session.person().id;
    const name = (id: string) => {
      const p = this.people.lookup(id);
      return p ? fullName(p) : id;
    };
    return [
      ...leaveStore.state().filter((l) => l.decision?.by === me).map((l) => ({ id: l.id, name: name(l.employeeId), summary: dateRange(l.start, l.end, l.halfDay), status: l.status, date: l.decision!.date })),
      ...overtimeStore.state().filter((o) => o.decision?.by === me).map((o) => ({ id: o.id, name: name(o.employeeId), summary: `${hours(o.hours)} on ${formatDate(o.date, "dayMonth")}`, status: o.status, date: o.decision!.date })),
    ]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 10);
  });

  protected approve(q: QueueItem) {
    if (q.kind === "leave") attempt(this.toast, () => this.actions.approveLeave(q.id), "Leave approved");
    else attempt(this.toast, () => this.actions.approveOvertime(q.id), "Overtime approved", "The hours are now eligible for payroll.");
  }
  protected reject(q: QueueItem, reason: string) {
    const ok = q.kind === "leave" ? attempt(this.toast, () => this.actions.rejectLeave(q.id, reason), "Leave rejected") : attempt(this.toast, () => this.actions.rejectOvertime(q.id, reason), "Overtime rejected");
    if (ok) this.rejecting.set(null);
  }
}
