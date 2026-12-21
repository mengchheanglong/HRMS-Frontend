import { Component, computed, inject, input, output, signal, type OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { LucideCalendarPlus, LucideChevronLeft, LucideChevronRight, LucideDynamicIcon, LucidePencil, LucideSlidersHorizontal } from "@lucide/angular";
import { deptName, OrgData } from "@/data/org";
import { PeopleData } from "@/data/people";
import { formatDate, fullName } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import { addDays, formatDays, weekday } from "@/lib/time";
import type { Employee } from "@/lib/types";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { updateById } from "@/mocks/store";
import { balanceStore, leaveStore, leaveTypeStore, type LeaveRequest, type LeaveType } from "@/mocks/time";
import { Guarded } from "@/shell/guard";
import { PersonCell } from "@/ui/avatar";
import { DemoTag, RequestStatus, StatusBadge } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { DetailSheet, FormDialog, ReasonDialog } from "@/ui/dialog";
import { DetailItem, DetailList, Timeline } from "@/ui/detail-list";
import { HrInput, HrNativeSelect, HrSelect, HrTextarea } from "@/ui/form-controls";
import { FormField } from "@/ui/form-field";
import { EmptyState, PageHeader } from "@/ui/layout-blocks";
import { Pagination } from "@/ui/pagination";
import { TabPanel, Tabs } from "@/ui/tabs";
import { ToastService } from "@/ui/toast";
import { SearchInput, Toolbar } from "@/ui/toolbar";
import { LeaveRequestDialog } from "./leave-request-dialog";
import { balanceFor, TimeActions } from "./time-actions";
import { availableDays, pendingDays } from "./time-rules";
import { approverLabel, attempt, dateRange, requestHistory } from "./time-shared";

const PAGE = 15;

/** HR balance adjustment with a recorded reason. */
@Component({
  selector: "hr-balance-adjust-dialog",
  imports: [FormDialog, FormField, HrInput, HrNativeSelect, HrTextarea, FormsModule],
  template: `
    <hr-form-dialog [title]="'Adjust balance · ' + name" description="Adjustments are added to the entitlement and kept with the reason. Use a negative number to reduce." submitLabel="Save adjustment" (submitted)="submit()" (closed)="closed.emit()">
      <hr-field fieldId="adj-type" label="Leave type" [required]="true">
        <select hrInput id="adj-type" [(ngModel)]="typeId">
          @for (t of types; track t.id) {
            <option [value]="t.id">{{ t.name }}</option>
          }
        </select>
      </hr-field>
      <hr-field fieldId="adj-days" label="Days (+ or −)" [required]="true" [error]="errors()['days']">
        <input hrInput id="adj-days" type="number" step="0.5" [(ngModel)]="days" [attr.aria-invalid]="errors()['days'] ? true : null" />
      </hr-field>
      <hr-field class="sm:col-span-2" fieldId="adj-reason" label="Reason" [required]="true" [error]="errors()['reason']">
        <textarea hrInput id="adj-reason" rows="2" [(ngModel)]="reason" [attr.aria-invalid]="errors()['reason'] ? true : null"></textarea>
      </hr-field>
    </hr-form-dialog>
  `,
})
export class BalanceAdjustDialog implements OnInit {
  readonly employee = input.required<Employee>();
  readonly closed = output<void>();
  private readonly actions = inject(TimeActions);
  private readonly toast = inject(ToastService);
  protected readonly types = leaveTypeStore.get().filter((t) => t.entitlementDays !== null);
  protected name = "";
  protected readonly typeId = signal("annual");
  protected readonly days = signal<number | null>(null);
  protected readonly reason = signal("");
  protected readonly errors = signal<Record<string, string>>({});

  ngOnInit() {
    this.name = fullName(this.employee());
  }

  protected submit() {
    const days = Number(this.days());
    const next: Record<string, string> = {};
    if (!days || Math.round(days * 2) !== days * 2) next["days"] = "Enter a non-zero number of days, in half days";
    if (this.reason().trim().length < 5) next["reason"] = "A reason is required (at least 5 characters)";
    this.errors.set(next);
    if (Object.keys(next).length) return;
    if (attempt(this.toast, () => this.actions.adjustBalance(this.employee().id, this.typeId(), days, this.reason()), "Balance adjusted")) this.closed.emit();
  }
}

/** LV-01: HR configures entitlements and paid status. Values are demo defaults, not statutory. */
@Component({
  selector: "hr-leave-type-dialog",
  imports: [FormDialog, FormField, HrInput, HrTextarea, FormsModule],
  template: `
    <hr-form-dialog [title]="'Edit ' + type().name" description="Changes apply to new requests. Existing balances are not recalculated in the prototype." submitLabel="Save leave type" (submitted)="submit()" (closed)="closed.emit()">
      <hr-field fieldId="lt-ent" label="Entitlement (days per year)" [error]="error()" hint="Leave empty for no balance">
        <input hrInput id="lt-ent" type="number" min="0" step="0.5" [(ngModel)]="entitlement" [attr.aria-invalid]="error() ? true : null" />
      </hr-field>
      <label class="flex items-center gap-2 self-end pb-2 text-sm">
        <input type="checkbox" class="size-4 accent-[var(--primary)]" [(ngModel)]="paid" /> Paid leave
      </label>
      <hr-field class="sm:col-span-2" fieldId="lt-note" label="Note for staff">
        <textarea hrInput id="lt-note" rows="2" [(ngModel)]="note"></textarea>
      </hr-field>
    </hr-form-dialog>
  `,
})
export class LeaveTypeDialog implements OnInit {
  readonly type = input.required<LeaveType>();
  readonly closed = output<void>();
  private readonly toast = inject(ToastService);
  protected readonly entitlement = signal<number | null>(null);
  protected readonly paid = signal(true);
  protected readonly note = signal("");
  protected readonly error = signal<string | null>(null);

  ngOnInit() {
    const t = this.type();
    this.entitlement.set(t.entitlementDays);
    this.paid.set(t.paid);
    this.note.set(t.note);
  }

  protected submit() {
    const raw = this.entitlement();
    const value = raw === null || (raw as unknown) === "" ? null : Number(raw);
    if (value !== null && (value < 0 || Math.round(value * 2) !== value * 2)) return this.error.set("Enter zero or more days, in half days");
    if (this.paid() && value === null) return this.error.set("Paid leave needs an entitlement");
    updateById(leaveTypeStore, this.type().id, { entitlementDays: value, paid: this.paid(), note: this.note().trim() });
    this.toast.success(`${this.type().name} updated`);
    this.closed.emit();
  }
}

interface CalendarDay {
  date: string;
  inMonth: boolean;
  holiday?: string;
  entries: { request: LeaveRequest; person: Employee | undefined }[];
}

/** Leave queue, department calendar, balances and policies (LV-01..07). */
@Component({
  selector: "hr-leave-page",
  imports: [
    Guarded,
    PageHeader,
    DemoTag,
    Btn,
    Tabs,
    TabPanel,
    Toolbar,
    SearchInput,
    HrSelect,
    PersonCell,
    RequestStatus,
    StatusBadge,
    EmptyState,
    Pagination,
    DetailSheet,
    DetailList,
    DetailItem,
    Timeline,
    ReasonDialog,
    LeaveRequestDialog,
    BalanceAdjustDialog,
    LeaveTypeDialog,
    LucideDynamicIcon,
  ],
  templateUrl: "./leave-page.html",
})
export class LeavePage {
  private readonly people = inject(PeopleData);
  private readonly org = inject(OrgData);
  private readonly session = inject(DemoSession);
  protected readonly actions = inject(TimeActions);
  private readonly toast = inject(ToastService);
  protected readonly isHr = this.session.isHr;
  protected readonly icons = { Add: LucideCalendarPlus, Prev: LucideChevronLeft, Next: LucideChevronRight, Pencil: LucidePencil, Adjust: LucideSlidersHorizontal };
  protected readonly deptName = deptName;
  protected readonly formatDate = formatDate;
  protected readonly formatDays = formatDays;
  protected readonly dateRange = dateRange;
  protected readonly pageSize = PAGE;
  protected readonly today = DEMO_TODAY;

  protected readonly tab = signal("requests");
  protected readonly tabs = computed(() => [
    { value: "requests", label: "Requests", count: this.scoped().filter((l) => l.status === "pending").length },
    { value: "calendar", label: "Calendar" },
    ...(this.isHr() ? [{ value: "balances", label: "Balances" }] : []),
    { value: "policies", label: "Leave types" },
  ]);

  // Filters
  protected readonly status = signal("pending");
  protected readonly dept = signal("all");
  protected readonly type = signal("all");
  protected readonly page = signal(1);
  protected readonly statusOptions = [
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
    { value: "cancelled", label: "Cancelled" },
    { value: "all", label: "All statuses" },
  ];
  protected readonly deptOptions = computed(() => [{ value: "all", label: "All departments" }, ...this.org.departments().map((d) => ({ value: d.id, label: d.name }))]);
  protected readonly typeOptions = computed(() => [{ value: "all", label: "All leave types" }, ...leaveTypeStore.state().map((t) => ({ value: t.id, label: t.name }))]);

  // Dialog state
  protected readonly selectedId = signal<string | null>(null);
  protected readonly requesting = signal(false);
  protected readonly rejecting = signal(false);
  protected readonly cancelling = signal(false);
  protected readonly adjusting = signal<Employee | null>(null);
  protected readonly editingType = signal<LeaveType | null>(null);

  protected typeName(id: string) {
    return leaveTypeStore.state().find((t) => t.id === id)?.name ?? id;
  }
  protected person(id: string) {
    return this.people.lookup(id);
  }
  protected nameOf = (id: string) => {
    const p = this.people.lookup(id);
    return p ? fullName(p) : id === "hr" ? "HR" : id;
  };
  protected approver(r: LeaveRequest) {
    return approverLabel(r.assignedTo, (id) => this.people.lookup(id));
  }

  /** Requests the current role may see: all for HR, own department for managers (AUTH-04, mock). */
  protected readonly scoped = computed(() => {
    const scope = this.session.departmentScope();
    return leaveStore.state().filter((l) => !scope || this.people.lookup(l.employeeId)?.departmentId === scope);
  });
  protected readonly filtered = computed(() =>
    this.scoped()
      .filter((l) => {
        if (this.status() !== "all" && l.status !== this.status()) return false;
        if (this.type() !== "all" && l.typeId !== this.type()) return false;
        if (this.dept() !== "all" && this.people.lookup(l.employeeId)?.departmentId !== this.dept()) return false;
        return true;
      })
      .sort((a, b) => (this.status() === "pending" ? a.start.localeCompare(b.start) : b.submittedDate.localeCompare(a.submittedDate))),
  );
  protected readonly current = computed(() => Math.min(this.page(), Math.max(1, Math.ceil(this.filtered().length / PAGE))));
  protected readonly pageRows = computed(() => this.filtered().slice((this.current() - 1) * PAGE, this.current() * PAGE));
  protected setFilter(sig: { set: (v: string) => void }, value: string) {
    sig.set(value);
    this.page.set(1);
  }

  // ----- Detail --------------------------------------------------------------
  protected readonly selected = computed(() => leaveStore.state().find((l) => l.id === this.selectedId()) ?? null);
  protected readonly selectedBalance = computed(() => {
    const r = this.selected();
    const t = r && leaveTypeStore.state().find((x) => x.id === r.typeId);
    if (!r || !t || t.entitlementDays === null) return null;
    const b = balanceFor(r.employeeId, r.typeId, balanceStore.state()) ?? { entitled: t.entitlementDays, used: 0, adjustments: [] };
    const pending = pendingDays(leaveStore.state(), r.employeeId, r.typeId);
    return { available: availableDays(b, pending), pending, used: b.used };
  });
  protected history(r: LeaveRequest) {
    return requestHistory(r, this.nameOf);
  }

  protected approve(r: LeaveRequest) {
    attempt(this.toast, () => this.actions.approveLeave(r.id), "Leave approved", `${formatDays(r.days)} deducted from the balance.`);
  }
  protected reject(reason: string) {
    const r = this.selected();
    if (r && attempt(this.toast, () => this.actions.rejectLeave(r.id, reason), "Leave rejected", "The employee will see the reason.")) this.rejecting.set(false);
  }
  protected cancel(reason: string) {
    const r = this.selected();
    if (!r) return;
    const wasApproved = r.status === "approved";
    if (attempt(this.toast, () => this.actions.cancelLeave(r.id, reason), wasApproved ? "Leave cancelled" : "Request withdrawn", wasApproved ? `${formatDays(r.days)} restored to the balance.` : "The reserved days are released."))
      this.cancelling.set(false);
  }

  // ----- Calendar (LV-07) ----------------------------------------------------
  protected readonly month = signal(DEMO_TODAY.slice(0, 7));
  protected readonly calDept = signal("all");
  protected readonly monthLabel = computed(() => new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${this.month()}-01T00:00:00Z`)));
  protected shiftMonth(delta: number) {
    const [y, m] = this.month().split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    this.month.set(d.toISOString().slice(0, 7));
  }
  protected readonly weeks = computed<CalendarDay[][]>(() => {
    const first = `${this.month()}-01`;
    const start = addDays(first, 1 - weekday(first));
    const holidays = new Map(this.org.settings().holidays.map((h) => [h.date, h.name]));
    const scope = this.session.departmentScope() ?? (this.calDept() === "all" ? null : this.calDept());
    const requests = leaveStore.state().filter((l) => (l.status === "approved" || l.status === "pending") && (!scope || this.people.lookup(l.employeeId)?.departmentId === scope));
    const weeks: CalendarDay[][] = [];
    let d = start;
    do {
      const week: CalendarDay[] = [];
      for (let i = 0; i < 7; i++, d = addDays(d, 1)) {
        const day = d;
        week.push({
          date: day,
          inMonth: day.startsWith(this.month()),
          holiday: holidays.get(day),
          // Weekends are left blank: leave isn't counted on unscheduled days.
          entries: weekday(day) >= 6 ? [] : requests.filter((l) => l.start <= day && day <= l.end).map((request) => ({ request, person: this.people.lookup(request.employeeId) })),
        });
      }
      weeks.push(week);
    } while (d.startsWith(this.month()));
    return weeks;
  });
  protected readonly agenda = computed(() => this.weeks().flat().filter((d) => d.inMonth && (d.entries.length || d.holiday)));
  protected readonly weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  // ----- Balances ------------------------------------------------------------
  protected readonly balQ = signal("");
  protected readonly balDept = signal("all");
  protected readonly balPage = signal(1);
  protected readonly balanceRows = computed(() => {
    const s = this.balQ().trim().toLowerCase();
    const balances = balanceStore.state();
    const requests = leaveStore.state();
    const types = leaveTypeStore.state().filter((t) => ["annual", "sick", "personal"].includes(t.id));
    return this.people
      .active()
      .filter((e) => (this.balDept() === "all" || e.departmentId === this.balDept()) && (!s || fullName(e).toLowerCase().includes(s) || e.id.toLowerCase().includes(s)))
      .sort((a, b) => fullName(a).localeCompare(fullName(b)))
      .map((e) => ({
        employee: e,
        cells: types.map((t) => {
          const b = balanceFor(e.id, t.id, balances) ?? { entitled: t.entitlementDays ?? 0, used: 0, adjustments: [] };
          const pending = pendingDays(requests, e.id, t.id);
          return { typeId: t.id, available: availableDays(b, pending), total: b.entitled + b.adjustments.reduce((n, a) => n + a.days, 0), pending, adjusted: b.adjustments.length > 0 };
        }),
      }));
  });
  protected readonly balCurrent = computed(() => Math.min(this.balPage(), Math.max(1, Math.ceil(this.balanceRows().length / PAGE))));
  protected readonly balPageRows = computed(() => this.balanceRows().slice((this.balCurrent() - 1) * PAGE, this.balCurrent() * PAGE));

  // ----- Policies ------------------------------------------------------------
  protected readonly leaveTypes = leaveTypeStore.state;
  protected readonly holidays = computed(() => this.org.settings().holidays);
}
