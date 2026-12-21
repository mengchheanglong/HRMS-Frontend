import { Component, computed, inject, input, output, signal, type OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { LucideCheck, LucideDynamicIcon, LucideLogIn, LucideLogOut, LucidePencil, LucidePlus, LucideRotateCcw, LucideTrash2 } from "@lucide/angular";
import { deptName } from "@/data/org";
import { PeopleData } from "@/data/people";
import { formatDate, fullName } from "@/lib/format";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { checklistStore, templateStore, type Checklist, type ChecklistTask, type TaskCategory } from "@/mocks/talent";
import { Guarded } from "@/shell/guard";
import { PersonCell } from "@/ui/avatar";
import { DemoTag, RequestStatus, StatusBadge } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { DetailSheet, FormDialog, ReasonDialog } from "@/ui/dialog";
import { DetailItem, DetailList } from "@/ui/detail-list";
import { HrInput, HrNativeSelect, HrTextarea } from "@/ui/form-controls";
import { FormField } from "@/ui/form-field";
import { EmptyState, PageHeader } from "@/ui/layout-blocks";
import { TabPanel, Tabs } from "@/ui/tabs";
import { ToastService } from "@/ui/toast";
import { TalentActions } from "./talent-actions";
import { checklistProgress, closeBlocker, type Errors } from "./talent-rules";
import { run } from "./talent-shared";

export const CATEGORY: Record<TaskCategory, string> = { documents: "Documents", orientation: "Orientation", equipment: "Equipment", access: "Access", clearance: "Exit clearance" };
const DEPARTURE: Record<NonNullable<Checklist["departure"]>["type"], string> = { resignation: "Resignation", termination: "Termination", contract_end: "Contract end", retirement: "Retirement" };

/** LIFE-02/04: start onboarding for an existing employee or an exit with departure details. */
@Component({
  selector: "hr-start-checklist-dialog",
  imports: [FormDialog, FormField, HrInput, HrNativeSelect, HrTextarea, FormsModule],
  template: `
    <hr-form-dialog
      [title]="kind() === 'offboarding' ? 'Start exit' : 'Start onboarding'"
      [description]="kind() === 'offboarding' ? 'Creates the exit checklist. Access is deactivated on the departure date once every task is completed or waived.' : 'For staff added without going through recruitment.'"
      [submitLabel]="kind() === 'offboarding' ? 'Start exit' : 'Start onboarding'"
      size="lg"
      (submitted)="submit()"
      (closed)="closed.emit()"
    >
      <hr-field class="sm:col-span-2" fieldId="sc-emp" label="Employee" [required]="true" [error]="errors()['employeeId']">
        <select hrInput id="sc-emp" [(ngModel)]="employeeId" [attr.aria-invalid]="errors()['employeeId'] ? true : null">
          <option value="">Select employee</option>
          @for (e of candidates(); track e.id) {
            <option [value]="e.id">{{ e.label }}</option>
          }
        </select>
      </hr-field>
      @if (kind() === "offboarding") {
        <hr-field fieldId="sc-date" label="Departure date" [required]="true" [error]="errors()['date']">
          <input hrInput id="sc-date" type="date" [(ngModel)]="date" [attr.aria-invalid]="errors()['date'] ? true : null" />
        </hr-field>
        <hr-field fieldId="sc-type" label="Type" [required]="true">
          <select hrInput id="sc-type" [(ngModel)]="type">
            <option value="resignation">Resignation</option>
            <option value="termination">Termination</option>
            <option value="contract_end">Contract end</option>
            <option value="retirement">Retirement</option>
          </select>
        </hr-field>
        <hr-field class="sm:col-span-2" fieldId="sc-reason" label="Reason and details" [required]="true" [error]="errors()['reason']">
          <textarea hrInput id="sc-reason" rows="2" [(ngModel)]="reason" [attr.aria-invalid]="errors()['reason'] ? true : null"></textarea>
        </hr-field>
      } @else {
        <hr-field fieldId="sc-tpl" label="Template" [required]="true">
          <select hrInput id="sc-tpl" [(ngModel)]="templateId">
            @for (t of onboardingTemplates; track t.id) {
              <option [value]="t.id">{{ t.name }}</option>
            }
          </select>
        </hr-field>
        <hr-field fieldId="sc-start" label="Start date" [required]="true">
          <input hrInput id="sc-start" type="date" [(ngModel)]="date" />
        </hr-field>
      }
    </hr-form-dialog>
  `,
})
export class StartChecklistDialog implements OnInit {
  readonly kind = input.required<Checklist["kind"]>();
  readonly closed = output<void>();
  private readonly people = inject(PeopleData);
  private readonly actions = inject(TalentActions);
  private readonly toast = inject(ToastService);
  protected readonly onboardingTemplates = templateStore.get().filter((t) => t.kind === "onboarding");
  protected readonly employeeId = signal("");
  protected readonly date = signal("2027-01-31");
  protected readonly type = signal<NonNullable<Checklist["departure"]>["type"]>("resignation");
  protected readonly reason = signal("");
  protected readonly templateId = signal("tpl-on-staff");
  protected readonly errors = signal<Errors>({});
  protected readonly candidates = computed(() => {
    const busy = new Set(checklistStore.state().filter((c) => c.kind === this.kind() && c.status === "in_progress").map((c) => c.employeeId));
    return this.people
      .active()
      .filter((e) => !busy.has(e.id))
      .sort((a, b) => fullName(a).localeCompare(fullName(b)))
      .map((e) => ({ id: e.id, label: `${fullName(e)} · ${e.id} · ${deptName(e.departmentId)}` }));
  });

  ngOnInit() {
    if (this.kind() === "onboarding") this.date.set(DEMO_TODAY);
  }

  protected submit() {
    if (!this.employeeId()) return this.errors.set({ employeeId: "Choose an employee" });
    this.errors.set({});
    const ok =
      this.kind() === "offboarding"
        ? run(this.toast, () => this.actions.startOffboarding(this.employeeId(), { date: this.date(), type: this.type(), reason: this.reason() }), { success: "Exit checklist started", onErrors: (e) => this.errors.set(e) })
        : run(this.toast, () => this.actions.startOnboarding(this.employeeId(), this.templateId(), this.date()), { success: "Onboarding checklist started" });
    if (ok) this.closed.emit();
  }
}

/** LIFE-02: reassign a task or move its due date. */
@Component({
  selector: "hr-task-assign-dialog",
  imports: [FormDialog, FormField, HrInput, FormsModule],
  template: `
    <hr-form-dialog [title]="'Assign · ' + task().title" submitLabel="Save" size="sm" (submitted)="submit()" (closed)="closed.emit()">
      <hr-field class="sm:col-span-2" fieldId="ta-who" label="Assigned to" [required]="true">
        <input hrInput id="ta-who" [(ngModel)]="assignee" />
      </hr-field>
      <hr-field class="sm:col-span-2" fieldId="ta-due" label="Due date" [required]="true">
        <input hrInput id="ta-due" type="date" [(ngModel)]="dueDate" />
      </hr-field>
    </hr-form-dialog>
  `,
})
export class TaskAssignDialog implements OnInit {
  readonly checklistId = input.required<string>();
  readonly task = input.required<ChecklistTask>();
  readonly closed = output<void>();
  private readonly actions = inject(TalentActions);
  private readonly toast = inject(ToastService);
  protected readonly assignee = signal("");
  protected readonly dueDate = signal("");
  ngOnInit() {
    this.assignee.set(this.task().assignee);
    this.dueDate.set(this.task().dueDate);
  }
  protected submit() {
    if (run(this.toast, () => this.actions.assignTask(this.checklistId(), this.task().id, this.assignee(), this.dueDate()), { success: "Task updated" })) this.closed.emit();
  }
}

/** Onboarding and exit checklists, plus templates (LIFE-01..05). */
@Component({
  selector: "hr-lifecycle-page",
  imports: [
    Guarded,
    PageHeader,
    DemoTag,
    Btn,
    Tabs,
    TabPanel,
    PersonCell,
    RequestStatus,
    StatusBadge,
    EmptyState,
    DetailSheet,
    DetailList,
    DetailItem,
    ReasonDialog,
    StartChecklistDialog,
    TaskAssignDialog,
    HrInput,
    HrNativeSelect,
    FormsModule,
    RouterLink,
    LucideDynamicIcon,
  ],
  templateUrl: "./lifecycle-page.html",
})
export class LifecyclePage {
  private readonly people = inject(PeopleData);
  protected readonly actions = inject(TalentActions);
  private readonly toast = inject(ToastService);
  protected readonly icons = { In: LucideLogIn, Out: LucideLogOut, Check: LucideCheck, Undo: LucideRotateCcw, Pencil: LucidePencil, Plus: LucidePlus, Trash: LucideTrash2 };
  protected readonly category = CATEGORY;
  protected readonly departure = DEPARTURE;
  protected readonly categories = Object.keys(CATEGORY) as TaskCategory[];
  protected readonly formatDate = formatDate;
  protected readonly deptName = deptName;
  protected readonly progress = checklistProgress;
  protected readonly today = DEMO_TODAY;

  protected readonly tab = signal("active");
  protected readonly tabs = computed(() => [
    { value: "active", label: "In progress", count: checklistStore.state().filter((c) => c.status === "in_progress").length },
    { value: "completed", label: "Completed" },
    { value: "templates", label: "Templates" },
  ]);
  protected readonly starting = signal<Checklist["kind"] | null>(null);

  protected person(id: string) {
    return this.people.lookup(id);
  }
  protected readonly active = computed(() =>
    checklistStore
      .state()
      .filter((c) => c.status === "in_progress")
      .sort((a, b) => a.kind.localeCompare(b.kind) || a.startDate.localeCompare(b.startDate)),
  );
  protected readonly completed = computed(() => checklistStore.state().filter((c) => c.status === "completed"));
  protected overdue(c: Checklist) {
    return c.tasks.filter((t) => t.status === "open" && t.dueDate < DEMO_TODAY).length;
  }
  protected nextDue(c: Checklist) {
    return c.tasks.filter((t) => t.status === "open").sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  }

  // ----- Detail -------------------------------------------------------------
  protected readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(() => checklistStore.state().find((c) => c.id === this.selectedId()) ?? null);
  protected readonly waiving = signal<ChecklistTask | null>(null);
  protected readonly assigning = signal<ChecklistTask | null>(null);
  protected grouped(c: Checklist) {
    return this.categories.map((cat) => ({ cat, tasks: c.tasks.filter((t) => t.category === cat) })).filter((g) => g.tasks.length);
  }
  protected blocker(c: Checklist) {
    return closeBlocker(c);
  }
  protected complete(c: Checklist, t: ChecklistTask) {
    run(this.toast, () => this.actions.completeTask(c.id, t.id));
  }
  protected reopen(c: Checklist, t: ChecklistTask) {
    run(this.toast, () => this.actions.reopenTask(c.id, t.id));
  }
  protected waive(reason: string) {
    const c = this.selected();
    const t = this.waiving();
    if (c && t && run(this.toast, () => this.actions.waiveTask(c.id, t.id, reason), { success: "Task waived", description: "The reason is kept on the checklist." })) this.waiving.set(null);
  }
  protected close(c: Checklist) {
    let outcome = "";
    const ok = run(this.toast, () => (outcome = this.actions.closeChecklist(c.id)));
    if (!ok) return;
    const name = fullName(this.person(c.employeeId)!);
    if (outcome === "deactivated") this.toast.success("Exit completed", { description: `${name} is now inactive. Their history is kept.` });
    else if (outcome === "scheduled") this.toast.success("Exit checklist closed", { description: `${name}'s access is deactivated on ${formatDate(c.departure!.date)} (a server job in the real system).` });
    else this.toast.success("Onboarding completed");
  }

  // ----- Templates ------------------------------------------------------------
  protected readonly templates = templateStore.state;
  protected readonly addingTo = signal<string | null>(null);
  protected readonly newTitle = signal("");
  protected readonly newCategory = signal<TaskCategory>("documents");
  protected readonly newAssignee = signal("HR Office");
  protected readonly newOffset = signal(0);
  protected openAdd(templateId: string) {
    this.addingTo.set(templateId);
    this.newTitle.set("");
    this.newOffset.set(0);
  }
  protected addTask(templateId: string) {
    const task = { title: this.newTitle(), category: this.newCategory(), assignee: this.newAssignee(), dueOffsetDays: Number(this.newOffset()) };
    if (run(this.toast, () => this.actions.addTemplateTask(templateId, task), { success: "Task added", description: "Applies to checklists started from now on." })) this.addingTo.set(null);
  }
  protected removeTask(templateId: string, index: number) {
    run(this.toast, () => this.actions.removeTemplateTask(templateId, index), { success: "Task removed from the template" });
  }
  protected offsetLabel(days: number, kind: Checklist["kind"]) {
    const anchor = kind === "onboarding" ? "start" : "departure";
    if (days === 0) return `On ${anchor} day`;
    return `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} ${days < 0 ? "before" : "after"} ${anchor}`;
  }
}
