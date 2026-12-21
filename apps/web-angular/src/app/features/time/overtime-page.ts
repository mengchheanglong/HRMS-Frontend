import { Component, computed, inject, output, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { LucideBadgeCheck, LucideDynamicIcon, LucideHourglass, LucideTimer, LucideTimerReset } from "@lucide/angular";
import { deptName, OrgData } from "@/data/org";
import { PeopleData } from "@/data/people";
import { formatDate, fullName } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { overtimeStore, type OvertimeRequest } from "@/mocks/time";
import { Guarded } from "@/shell/guard";
import { PersonCell } from "@/ui/avatar";
import { DemoTag, RequestStatus, StatusBadge } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { DetailSheet, FormDialog, ReasonDialog } from "@/ui/dialog";
import { DetailItem, DetailList, Timeline } from "@/ui/detail-list";
import { HrInput, HrSelect, HrTextarea } from "@/ui/form-controls";
import { FormField } from "@/ui/form-field";
import { EmptyState, PageHeader, StatCard } from "@/ui/layout-blocks";
import { ToastService } from "@/ui/toast";
import { Toolbar } from "@/ui/toolbar";
import { TimeActions, ValidationFailed } from "./time-actions";
import { OVERTIME_MAX_HOURS, type Errors } from "./time-rules";
import { approverLabel, attempt, requestHistory } from "./time-shared";

export const hours = (h: number) => `${h % 1 === 0 ? h : h.toFixed(2).replace(/0$/, "")} h`;

/** ATT-06: the signed-in person records overtime they worked. */
@Component({
  selector: "hr-overtime-request-dialog",
  imports: [FormDialog, FormField, HrInput, HrTextarea, FormsModule],
  template: `
    <hr-form-dialog title="Request overtime" description="For work already done. Your assigned approver decides; only approved hours go to payroll." submitLabel="Submit request" (submitted)="submit()" (closed)="closed.emit()">
      <hr-field fieldId="ot-date" label="Date worked" [required]="true" [error]="errors()['date']">
        <input hrInput id="ot-date" type="date" [max]="today" [(ngModel)]="date" [attr.aria-invalid]="errors()['date'] ? true : null" />
      </hr-field>
      <hr-field fieldId="ot-hours" label="Hours" [required]="true" [error]="errors()['hours']" [hint]="'Quarter hours, up to ' + max + ' (proposed limit)'">
        <input hrInput id="ot-hours" type="number" min="0.25" [max]="max" step="0.25" [(ngModel)]="hours" [attr.aria-invalid]="errors()['hours'] ? true : null" />
      </hr-field>
      <hr-field class="sm:col-span-2" fieldId="ot-reason" label="Work done" [required]="true" [error]="errors()['reason']">
        <textarea hrInput id="ot-reason" rows="2" [(ngModel)]="reason" [attr.aria-invalid]="errors()['reason'] ? true : null"></textarea>
      </hr-field>
    </hr-form-dialog>
  `,
})
export class OvertimeRequestDialog {
  readonly closed = output<void>();
  private readonly session = inject(DemoSession);
  private readonly actions = inject(TimeActions);
  private readonly toast = inject(ToastService);
  protected readonly today = DEMO_TODAY;
  protected readonly max = OVERTIME_MAX_HOURS;
  protected readonly date = signal(DEMO_TODAY);
  protected readonly hours = signal<number | null>(null);
  protected readonly reason = signal("");
  protected readonly errors = signal<Errors>({});

  protected submit() {
    try {
      const created = this.actions.submitOvertime({ employeeId: this.session.person().id, date: this.date(), hours: Number(this.hours()), reason: this.reason() });
      this.toast.success(`${created.id} submitted`, { description: created.assignedTo === "hr" ? "Routed to HR for a decision." : "Routed to your assigned approver." });
      this.closed.emit();
    } catch (e) {
      if (e instanceof ValidationFailed) this.errors.set(e.errors);
      else this.toast.error(e instanceof Error ? e.message : "Something went wrong.");
    }
  }
}

/** Overtime requests and decisions (ATT-06, ATT-07). */
@Component({
  selector: "hr-overtime-page",
  imports: [Guarded, PageHeader, DemoTag, Btn, StatCard, Toolbar, HrSelect, PersonCell, RequestStatus, StatusBadge, EmptyState, DetailSheet, DetailList, DetailItem, Timeline, ReasonDialog, OvertimeRequestDialog, LucideDynamicIcon],
  template: `
    <hr-guarded path="/time/overtime" title="Overtime">
      <hr-page-header title="Overtime" [breadcrumbs]="[{ label: 'Time' }, { label: 'Overtime' }]">
        <ng-container description><span>Requests and decisions. Only approved hours are eligible for payroll.</span><hr-demo-tag /></ng-container>
        <button actions hrBtn size="lg" (click)="requesting.set(true)"><svg [lucideIcon]="icons.Add"></svg> Request my overtime</button>
      </hr-page-header>

      <div class="mb-4 grid gap-4 sm:grid-cols-3">
        <hr-stat-card label="Pending" [value]="totals().pendingCount" [icon]="icons.Pending" [hint]="hours(totals().pendingHours) + ' waiting for a decision'" />
        <hr-stat-card [label]="'Approved · ' + monthLabel()" [value]="hours(totals().approvedHours)" [icon]="icons.Approved" hint="Eligible for payroll" />
        <hr-stat-card [label]="'Rejected · ' + monthLabel()" [value]="totals().rejected" [icon]="icons.Rejected" hint="Not paid" />
      </div>

      <section class="card" aria-label="Overtime requests">
        <hr-toolbar>
          <hr-select class="sm:w-44" label="Status" [options]="statusOptions" [(value)]="status" />
          <hr-select class="sm:w-44" label="Month" [options]="monthOptions" [(value)]="month" />
          <hr-select class="sm:w-56" label="Department" [options]="deptOptions()" [(value)]="dept" />
        </hr-toolbar>
        @if (rows().length === 0) {
          <hr-empty title="No overtime matches these filters" />
        } @else {
          <div class="tbl-wrap">
            <table class="tbl min-w-[960px]">
              <caption class="sr-only">Overtime requests</caption>
              <thead>
                <tr>
                  <th scope="col">Employee</th>
                  <th scope="col">Date</th>
                  <th scope="col" class="num">Hours</th>
                  <th scope="col">Work done</th>
                  <th scope="col">Approver</th>
                  <th scope="col">Status</th>
                  <th scope="col">Payroll</th>
                  <th scope="col"><span class="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                @for (r of rows(); track r.id) {
                  @let p = person(r.employeeId);
                  <tr>
                    <td><hr-person [employee]="p" [sub]="p ? deptName(p.departmentId) : ''" /></td>
                    <td>{{ formatDate(r.date) }}<span class="block font-mono text-xs text-muted-foreground">{{ r.id }}</span></td>
                    <td class="num">{{ hours(r.hours) }}</td>
                    <td class="max-w-56"><span class="line-clamp-2">{{ r.reason }}</span></td>
                    <td>{{ approver(r) }}<span class="block text-xs text-muted-foreground">{{ r.assignmentNote }}</span></td>
                    <td><hr-request-status [status]="r.status" /></td>
                    <td>
                      @if (r.status === "approved") {
                        <hr-status tone="success">Eligible</hr-status>
                      } @else {
                        <span class="text-xs text-muted-foreground">Not eligible</span>
                      }
                    </td>
                    <td class="text-right">
                      <button hrBtn variant="ghost" size="sm" (click)="selectedId.set(r.id)" [attr.aria-label]="'Open ' + r.id">{{ r.status === "pending" && actions.canDecide(r).allowed ? "Review" : "View" }}</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

      @if (selected(); as s) {
        @let right = actions.canDecide(s);
        <hr-detail-sheet [title]="'Overtime · ' + s.id" [description]="nameOf(s.employeeId)" (closed)="selectedId.set(null)">
          <dl hrDetailList>
            <div hrDetail label="Employee"><hr-person [employee]="person(s.employeeId)" /></div>
            <div hrDetail label="Date worked">{{ formatDate(s.date, "long") }}</div>
            <div hrDetail label="Hours">{{ hours(s.hours) }}</div>
            <div hrDetail label="Work done">{{ s.reason }}</div>
            <div hrDetail label="Approver">{{ approver(s) }} <span class="text-muted-foreground">· {{ s.assignmentNote }}</span></div>
            <div hrDetail label="Status"><hr-request-status [status]="s.status" /></div>
            <div hrDetail label="Payroll">{{ s.status === "approved" ? "Eligible. Payroll records it once when the run is prepared." : "Not eligible" }}</div>
          </dl>
          <h3 class="mt-6 mb-3 text-sm font-semibold">History</h3>
          <hr-timeline [items]="history(s)" />
          @if (s.status === "pending") {
            <ng-container footer>
              @if (right.allowed) {
                <button hrBtn variant="outline" (click)="rejecting.set(true)">Reject</button>
                <button hrBtn (click)="approve(s)">Approve</button>
              } @else {
                <p class="text-xs text-muted-foreground">{{ right.reason }}</p>
              }
            </ng-container>
          }
        </hr-detail-sheet>
      }
      @if (rejecting()) {
        <hr-reason-dialog title="Reject overtime" description="The employee will see this reason. Rejected hours are not paid." submitLabel="Reject request" [destructive]="true" [reasonRequired]="true" (confirmed)="reject($event)" (closed)="rejecting.set(false)" />
      }
      @if (requesting()) {
        <hr-overtime-request-dialog (closed)="requesting.set(false)" />
      }
    </hr-guarded>
  `,
})
export class OvertimePage {
  private readonly people = inject(PeopleData);
  private readonly org = inject(OrgData);
  private readonly session = inject(DemoSession);
  protected readonly actions = inject(TimeActions);
  private readonly toast = inject(ToastService);
  protected readonly icons = { Add: LucideTimer, Pending: LucideHourglass, Approved: LucideBadgeCheck, Rejected: LucideTimerReset };
  protected readonly deptName = deptName;
  protected readonly formatDate = formatDate;
  protected readonly hours = hours;

  protected readonly status = signal("all");
  protected readonly month = signal(DEMO_TODAY.slice(0, 7));
  protected readonly dept = signal("all");
  protected readonly selectedId = signal<string | null>(null);
  protected readonly rejecting = signal(false);
  protected readonly requesting = signal(false);
  protected readonly statusOptions = [
    { value: "all", label: "All statuses" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
  ];
  protected readonly monthOptions = [
    { value: "2026-12", label: "December 2026" },
    { value: "2026-11", label: "November 2026" },
    { value: "all", label: "All months" },
  ];
  protected readonly monthLabel = computed(() => this.monthOptions.find((m) => m.value === this.month())?.label ?? "");
  protected readonly deptOptions = computed(() => [{ value: "all", label: "All departments" }, ...this.org.departments().map((d) => ({ value: d.id, label: d.name }))]);

  private readonly inMonth = computed(() => {
    const scope = this.session.departmentScope();
    return overtimeStore
      .state()
      .filter((o) => (this.month() === "all" || o.date.startsWith(this.month())) && (!scope || this.people.lookup(o.employeeId)?.departmentId === scope))
      .filter((o) => this.dept() === "all" || this.people.lookup(o.employeeId)?.departmentId === this.dept());
  });
  protected readonly rows = computed(() =>
    this.inMonth()
      .filter((o) => this.status() === "all" || o.status === this.status())
      .sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending") || b.date.localeCompare(a.date)),
  );
  protected readonly totals = computed(() => {
    const all = this.inMonth();
    const pending = overtimeStore.state().filter((o) => o.status === "pending");
    return {
      pendingCount: pending.length,
      pendingHours: pending.reduce((n, o) => n + o.hours, 0),
      approvedHours: all.filter((o) => o.status === "approved").reduce((n, o) => n + o.hours, 0),
      rejected: all.filter((o) => o.status === "rejected").length,
    };
  });

  protected readonly selected = computed(() => overtimeStore.state().find((o) => o.id === this.selectedId()) ?? null);
  protected person(id: string) {
    return this.people.lookup(id);
  }
  protected nameOf = (id: string) => {
    const p = this.people.lookup(id);
    return p ? fullName(p) : id;
  };
  protected approver(r: OvertimeRequest) {
    return approverLabel(r.assignedTo, (id) => this.people.lookup(id));
  }
  protected history(r: OvertimeRequest) {
    return requestHistory(r, this.nameOf);
  }
  protected approve(r: OvertimeRequest) {
    attempt(this.toast, () => this.actions.approveOvertime(r.id), "Overtime approved", `${hours(r.hours)} are now eligible for payroll.`);
  }
  protected reject(reason: string) {
    const r = this.selected();
    if (r && attempt(this.toast, () => this.actions.rejectOvertime(r.id, reason), "Overtime rejected")) this.rejecting.set(false);
  }
}
