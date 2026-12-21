import { Component, computed, inject, output, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { LucideArrowRight, LucideDynamicIcon, LucidePlus } from "@lucide/angular";
import { deptName, OrgData } from "@/data/org";
import { PeopleData } from "@/data/people";
import { formatDate, fullName } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { movementStore, type MovementRequest } from "@/mocks/people-ops";
import { updateById } from "@/mocks/store";
import { Guarded } from "@/shell/guard";
import { PersonCell } from "@/ui/avatar";
import { DemoTag, RequestStatus, StatusBadge } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { DetailSheet, FormDialog, ReasonDialog } from "@/ui/dialog";
import { DetailItem, DetailList, Timeline, type TimelineItem } from "@/ui/detail-list";
import { HrInput, HrNativeSelect, HrSelect, HrTextarea } from "@/ui/form-controls";
import { FormField } from "@/ui/form-field";
import { EmptyState, PageHeader } from "@/ui/layout-blocks";
import { ToastService } from "@/ui/toast";
import { Toolbar } from "@/ui/toolbar";
import { canApplyMovement, selfInvolved } from "./people-rules";

const SALARY: Record<MovementRequest["salaryAdjustment"], string> = {
  not_required: "Not required",
  awaiting_payroll: "Awaiting payroll approval",
  recorded_by_payroll: "Recorded by payroll",
};

/** PROM-01: HR or an assigned manager submits a request. */
@Component({
  selector: "hr-new-movement-dialog",
  imports: [FormDialog, FormField, HrInput, HrNativeSelect, HrTextarea, FormsModule],
  template: `
    <hr-form-dialog title="New promotion or transfer" submitLabel="Submit request" size="lg" (submitted)="submit()" (closed)="closed.emit()">
      <hr-field fieldId="mv-emp" label="Employee" [required]="true" [error]="errors()['employee']">
        <select hrInput id="mv-emp" [(ngModel)]="employeeId" [attr.aria-invalid]="errors()['employee'] ? true : null">
          <option value="">Select employee</option>
          @for (e of candidates(); track e.id) {
            <option [value]="e.id">{{ e.label }}</option>
          }
        </select>
      </hr-field>
      <hr-field fieldId="mv-kind" label="Type" [required]="true">
        <select hrInput id="mv-kind" [(ngModel)]="kind">
          <option value="promotion">Promotion</option>
          <option value="transfer">Transfer</option>
        </select>
      </hr-field>
      @if (employee(); as e) {
        <p class="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground sm:col-span-2">Current: {{ e.position }} · {{ deptName(e.departmentId) }}</p>
      }
      <hr-field fieldId="mv-dept" label="Proposed department" [required]="true" [error]="errors()['toDept']">
        <select hrInput id="mv-dept" [ngModel]="targetDept()" (ngModelChange)="toDept.set($event)">
          <option value="">Select department</option>
          @for (d of departments(); track d.id) {
            <option [value]="d.id">{{ d.name }}</option>
          }
        </select>
      </hr-field>
      <hr-field fieldId="mv-pos" label="Proposed position" [required]="true" [error]="errors()['toPos']">
        <input hrInput id="mv-pos" list="mv-pos-list" [(ngModel)]="toPos" [attr.aria-invalid]="errors()['toPos'] ? true : null" />
        <datalist id="mv-pos-list">
          @for (p of posOptions(); track p.id) {
            <option [value]="p.title"></option>
          }
        </datalist>
      </hr-field>
      <hr-field fieldId="mv-eff" label="Effective date" [required]="true" [error]="errors()['effective']">
        <input hrInput id="mv-eff" type="date" [(ngModel)]="effective" [attr.aria-invalid]="errors()['effective'] ? true : null" />
      </hr-field>
      <div class="hidden sm:block"></div>
      <hr-field class="sm:col-span-2" fieldId="mv-reason" label="Reason" [required]="true" [error]="errors()['reason']">
        <textarea hrInput id="mv-reason" rows="3" [(ngModel)]="reason" [attr.aria-invalid]="errors()['reason'] ? true : null"></textarea>
      </hr-field>
    </hr-form-dialog>
  `,
})
export class NewMovementDialog {
  readonly closed = output<void>();
  private readonly people = inject(PeopleData);
  private readonly org = inject(OrgData);
  private readonly session = inject(DemoSession);
  private readonly toast = inject(ToastService);
  protected readonly deptName = deptName;
  protected readonly employeeId = signal("");
  protected readonly kind = signal<MovementRequest["kind"]>("promotion");
  protected readonly toDept = signal("");
  protected readonly toPos = signal("");
  protected readonly effective = signal("2027-01-01");
  protected readonly reason = signal("");
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly departments = computed(() => this.org.departments().filter((d) => !d.archived));
  protected readonly candidates = computed(() => {
    const scope = this.session.departmentScope();
    return this.people
      .active()
      .filter((e) => e.id !== this.session.person().id && (!scope || e.departmentId === scope))
      .sort((a, b) => fullName(a).localeCompare(fullName(b)))
      .map((e) => ({ id: e.id, label: `${fullName(e)} · ${e.id}` }));
  });
  protected readonly employee = computed(() => this.people.lookup(this.employeeId()));
  protected readonly targetDept = computed(() => this.toDept() || this.employee()?.departmentId || "");
  protected readonly posOptions = computed(() => this.org.positions().filter((p) => p.status === "active" && p.departmentId === this.targetDept()));

  protected submit() {
    const employee = this.employee();
    const dept = this.targetDept();
    const pos = this.toPos().trim();
    const next: Record<string, string> = {};
    if (!employee) next["employee"] = "Choose an employee";
    if (!dept) next["toDept"] = "Choose a department";
    if (!pos) next["toPos"] = "Choose or enter a position";
    if (employee && dept === employee.departmentId && pos === employee.position) next["toPos"] = "The proposed position is the same as the current one";
    if (this.effective() < DEMO_TODAY) next["effective"] = "The effective date can't be in the past";
    if (this.reason().trim().length < 10) next["reason"] = "Explain the reason (at least 10 characters)";
    if (employee && movementStore.get().some((m) => m.employeeId === employee.id && (m.status === "pending" || m.status === "approved"))) next["employee"] = "This employee already has an open request";
    this.errors.set(next);
    if (Object.keys(next).length || !employee) return;
    const id = `MV-2026-${String(movementStore.get().length + 22).padStart(3, "0")}`;
    movementStore.set((list) => [
      {
        id,
        kind: this.kind(),
        employeeId: employee.id,
        from: { departmentId: employee.departmentId, position: employee.position },
        to: { departmentId: dept, position: pos },
        effectiveDate: this.effective(),
        reason: this.reason().trim(),
        requestedBy: this.session.person().id,
        requestedDate: DEMO_TODAY,
        status: "pending",
        salaryAdjustment: this.kind() === "promotion" ? "awaiting_payroll" : "not_required",
      },
      ...list,
    ]);
    this.toast.success(`${id} submitted`, { description: "An authorized HR user will review it." });
    this.closed.emit();
  }
}

/** Promotion and transfer requests (PROM-01..04). */
@Component({
  selector: "hr-movements-page",
  imports: [
    Guarded,
    PageHeader,
    DemoTag,
    Btn,
    Toolbar,
    HrSelect,
    PersonCell,
    RequestStatus,
    StatusBadge,
    EmptyState,
    DetailSheet,
    DetailList,
    DetailItem,
    Timeline,
    ReasonDialog,
    NewMovementDialog,
    LucideDynamicIcon,
  ],
  templateUrl: "./movements-page.html",
})
export class MovementsPage {
  private readonly people = inject(PeopleData);
  private readonly session = inject(DemoSession);
  private readonly toast = inject(ToastService);
  protected readonly isHr = this.session.isHr;
  protected readonly icons = { Plus: LucidePlus, Arrow: LucideArrowRight };
  protected readonly deptName = deptName;
  protected readonly formatDate = formatDate;
  protected readonly salary = SALARY;
  protected readonly today = DEMO_TODAY;

  protected readonly status = signal("all");
  protected readonly selectedId = signal<string | null>(null);
  protected readonly creating = signal(false);
  protected readonly rejecting = signal(false);
  protected readonly statusOptions = [
    { value: "all", label: "All statuses" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved, not applied" },
    { value: "applied", label: "Applied" },
    { value: "rejected", label: "Rejected" },
  ];

  protected readonly rows = computed(() =>
    movementStore
      .state()
      .filter((r) => this.status() === "all" || r.status === this.status())
      .sort((a, b) => b.requestedDate.localeCompare(a.requestedDate)),
  );
  protected readonly selected = computed(() => movementStore.state().find((r) => r.id === this.selectedId()) ?? null);

  protected person(id: string | undefined) {
    return this.people.lookup(id);
  }
  protected nameOf(id: string | undefined, fallback = "HR Office") {
    const p = this.people.lookup(id);
    return p ? fullName(p) : fallback;
  }
  /** No self-approval: requesters and the subject of a request can't decide it. */
  protected selfInvolved(r: MovementRequest) {
    return selfInvolved(r, this.session.person().id);
  }
  protected canApply(r: MovementRequest) {
    return canApplyMovement(r, DEMO_TODAY);
  }

  protected history(r: MovementRequest): TimelineItem[] {
    const items: TimelineItem[] = [];
    if (r.appliedDate) items.push({ key: "applied", date: r.appliedDate, title: "Applied to the employee record", current: true });
    if (r.decision)
      items.push({
        key: "decision",
        date: r.decision.date,
        title: r.status === "rejected" ? "Rejected" : "Approved",
        detail: [this.nameOf(r.decision.by, "HR"), r.decision.reason].filter(Boolean).join(" · "),
      });
    items.push({ key: "requested", date: r.requestedDate, title: "Requested", detail: this.nameOf(r.requestedBy) });
    return items;
  }

  protected approve(r: MovementRequest) {
    updateById(movementStore, r.id, { status: "approved", decision: { by: this.session.person().id, date: DEMO_TODAY } });
    this.toast.success("Request approved", { description: r.effectiveDate <= DEMO_TODAY ? "It can be applied now." : `Apply it on ${formatDate(r.effectiveDate)}.` });
  }

  protected reject(reason: string) {
    const r = this.selected();
    if (!r) return;
    updateById(movementStore, r.id, { status: "rejected", decision: { by: this.session.person().id, date: DEMO_TODAY, reason } });
    this.rejecting.set(false);
    this.toast.success("Request rejected");
  }

  /** PROM-03: applies the change exactly once and keeps the prior assignment in history. */
  protected apply(r: MovementRequest) {
    const latest = movementStore.get().find((x) => x.id === r.id);
    if (!latest || !canApplyMovement(latest, DEMO_TODAY)) {
      this.toast.error("This request has already been applied or is not approved.");
      return;
    }
    this.people.update(r.employeeId, { departmentId: r.to.departmentId, position: r.to.position }, fullName(this.session.person()));
    updateById(movementStore, r.id, { status: "applied", appliedDate: DEMO_TODAY });
    this.toast.success(`${r.kind === "promotion" ? "Promotion" : "Transfer"} applied`, { description: "The previous assignment is kept in the employee's history." });
  }
}
