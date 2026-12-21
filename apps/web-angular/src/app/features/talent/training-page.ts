import { Component, computed, inject, input, output, signal, type OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { LucideAward, LucideDynamicIcon, LucidePencil, LucidePlus, LucideUserPlus } from "@lucide/angular";
import { deptName } from "@/data/org";
import { PeopleData } from "@/data/people";
import { formatDate, fullName } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { trainingStore, type Participant, type TrainingProgram } from "@/mocks/talent";
import { Guarded } from "@/shell/guard";
import { PersonCell } from "@/ui/avatar";
import { DemoTag, RequestStatus, StatusBadge } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { DetailSheet, FormDialog, ReasonDialog } from "@/ui/dialog";
import { HrInput, HrNativeSelect, HrSelect, HrTextarea } from "@/ui/form-controls";
import { FormField } from "@/ui/form-field";
import { EmptyState, PageHeader } from "@/ui/layout-blocks";
import { Pagination } from "@/ui/pagination";
import { TabPanel, Tabs } from "@/ui/tabs";
import { ToastService } from "@/ui/toast";
import { SearchInput, Toolbar } from "@/ui/toolbar";
import { TalentActions } from "./talent-actions";
import { seatsTaken, type Errors } from "./talent-rules";
import { run } from "./talent-shared";

const PAGE = 15;
const AUDIENCE: Record<TrainingProgram["audience"], string> = { all: "All staff", academic: "Academic staff", non_academic: "Non-academic staff" };

/** TRN-01: create or edit a program. */
@Component({
  selector: "hr-program-dialog",
  imports: [FormDialog, FormField, HrInput, HrNativeSelect, HrTextarea, FormsModule],
  template: `
    <hr-form-dialog [title]="program() ? 'Edit ' + program()!.title : 'New training program'" [submitLabel]="program() ? 'Save changes' : 'Create program'" size="lg" (submitted)="submit()" (closed)="closed.emit()">
      <hr-field class="sm:col-span-2" fieldId="pg-title" label="Title" [required]="true" [error]="errors()['title']">
        <input hrInput id="pg-title" [(ngModel)]="title" [attr.aria-invalid]="errors()['title'] ? true : null" />
      </hr-field>
      <hr-field class="sm:col-span-2" fieldId="pg-desc" label="Description" [required]="true" [error]="errors()['description']">
        <textarea hrInput id="pg-desc" rows="2" [(ngModel)]="description" [attr.aria-invalid]="errors()['description'] ? true : null"></textarea>
      </hr-field>
      <hr-field fieldId="pg-provider" label="Provider" [required]="true" [error]="errors()['provider']">
        <input hrInput id="pg-provider" [(ngModel)]="provider" [attr.aria-invalid]="errors()['provider'] ? true : null" />
      </hr-field>
      <hr-field fieldId="pg-aud" label="Open to" [required]="true">
        <select hrInput id="pg-aud" [(ngModel)]="audience">
          <option value="all">All staff</option>
          <option value="academic">Academic staff</option>
          <option value="non_academic">Non-academic staff</option>
        </select>
      </hr-field>
      <hr-field fieldId="pg-start" label="Start date" [required]="true" [error]="errors()['startDate']">
        <input hrInput id="pg-start" type="date" [(ngModel)]="startDate" />
      </hr-field>
      <hr-field fieldId="pg-end" label="End date" [required]="true" [error]="errors()['endDate']">
        <input hrInput id="pg-end" type="date" [(ngModel)]="endDate" [attr.aria-invalid]="errors()['endDate'] ? true : null" />
      </hr-field>
      <hr-field fieldId="pg-cap" label="Seats" [required]="true" [error]="errors()['capacity']">
        <input hrInput id="pg-cap" type="number" min="1" step="1" [(ngModel)]="capacity" [attr.aria-invalid]="errors()['capacity'] ? true : null" />
      </hr-field>
    </hr-form-dialog>
  `,
})
export class ProgramDialog implements OnInit {
  readonly program = input<TrainingProgram | undefined>(undefined);
  readonly closed = output<void>();
  private readonly actions = inject(TalentActions);
  private readonly toast = inject(ToastService);
  protected readonly title = signal("");
  protected readonly description = signal("");
  protected readonly provider = signal("Internal — HR Office");
  protected readonly audience = signal<TrainingProgram["audience"]>("all");
  protected readonly startDate = signal("2027-02-15");
  protected readonly endDate = signal("2027-02-15");
  protected readonly capacity = signal(20);
  protected readonly errors = signal<Errors>({});
  ngOnInit() {
    const p = this.program();
    if (!p) return;
    this.title.set(p.title);
    this.description.set(p.description);
    this.provider.set(p.provider);
    this.audience.set(p.audience);
    this.startDate.set(p.startDate);
    this.endDate.set(p.endDate);
    this.capacity.set(p.capacity);
  }
  protected submit() {
    const draft = { title: this.title(), description: this.description(), provider: this.provider(), audience: this.audience(), startDate: this.startDate(), endDate: this.endDate(), capacity: Number(this.capacity()) };
    if (run(this.toast, () => this.actions.saveProgram(this.program()?.id ?? null, draft), { success: this.program() ? "Program updated" : "Program created", onErrors: (e) => this.errors.set(e) })) this.closed.emit();
  }
}

/** Training programs, applications, attendance, completion and participation (TRN-01..04). */
@Component({
  selector: "hr-training-page",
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
    HrInput,
    HrNativeSelect,
    FormsModule,
    PersonCell,
    RequestStatus,
    StatusBadge,
    EmptyState,
    Pagination,
    DetailSheet,
    ReasonDialog,
    ProgramDialog,
    LucideDynamicIcon,
  ],
  templateUrl: "./training-page.html",
})
export class TrainingPage {
  private readonly people = inject(PeopleData);
  private readonly session = inject(DemoSession);
  protected readonly actions = inject(TalentActions);
  private readonly toast = inject(ToastService);
  protected readonly icons = { Plus: LucidePlus, Pencil: LucidePencil, Assign: LucideUserPlus, Award: LucideAward };
  protected readonly audience = AUDIENCE;
  protected readonly formatDate = formatDate;
  protected readonly deptName = deptName;
  protected readonly seatsTaken = seatsTaken;
  protected readonly today = DEMO_TODAY;
  protected readonly pageSize = PAGE;
  protected readonly me = computed(() => this.session.person());

  protected readonly tab = signal("programs");
  protected readonly tabs = computed(() => [
    { value: "programs", label: "Programs", count: trainingStore.state().filter((p) => p.status === "open").length },
    { value: "participation", label: "Participation" },
  ]);
  protected readonly programDialog = signal<{ program?: TrainingProgram } | null>(null);

  // ----- Programs -------------------------------------------------------------
  protected readonly programStatus = signal("current");
  protected readonly programStatusOptions = [
    { value: "current", label: "Open and in progress" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
    { value: "all", label: "All programs" },
  ];
  protected readonly programs = computed(() =>
    trainingStore
      .state()
      .filter((p) => {
        const s = this.programStatus();
        return s === "all" || (s === "current" ? p.status === "open" || p.status === "in_progress" : p.status === s);
      })
      .sort((a, b) => (this.programStatus() === "completed" ? b.startDate.localeCompare(a.startDate) : a.startDate.localeCompare(b.startDate))),
  );
  protected pendingCount(p: TrainingProgram) {
    return p.participants.filter((x) => x.status === "applied").length;
  }
  protected myEntry(p: TrainingProgram) {
    return p.participants.find((x) => x.employeeId === this.me().id && x.status !== "rejected");
  }
  protected canApply(p: TrainingProgram) {
    return p.status === "open" && !this.myEntry(p) && (p.audience === "all" || p.audience === this.me().category) && seatsTaken(p) < p.capacity;
  }
  protected apply(p: TrainingProgram) {
    run(this.toast, () => this.actions.apply(p.id), { success: "Application sent", description: "HR will approve or reject it." });
  }

  // ----- Program detail ---------------------------------------------------------
  protected readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(() => trainingStore.state().find((p) => p.id === this.selectedId()) ?? null);
  protected readonly rejecting = signal<Participant | null>(null);
  protected readonly completing = signal<Participant | null>(null);
  protected readonly certificate = signal("");
  protected readonly assignId = signal("");
  protected sortedParticipants(p: TrainingProgram) {
    const order = { applied: 0, approved: 1, rejected: 2 };
    return [...p.participants].sort((a, b) => order[a.status] - order[b.status] || this.nameOf(a.employeeId).localeCompare(this.nameOf(b.employeeId)));
  }
  protected assignable(p: TrainingProgram) {
    const taken = new Set(p.participants.filter((x) => x.status !== "rejected").map((x) => x.employeeId));
    return this.people
      .active()
      .filter((e) => !taken.has(e.id) && (p.audience === "all" || e.category === p.audience))
      .sort((a, b) => fullName(a).localeCompare(fullName(b)));
  }
  protected nameOf(id: string) {
    const p = this.people.lookup(id);
    return p ? fullName(p) : id;
  }
  protected person(id: string) {
    return this.people.lookup(id);
  }
  protected approve(p: TrainingProgram, x: Participant) {
    run(this.toast, () => this.actions.decideApplication(p.id, x.employeeId, true), { success: `${this.nameOf(x.employeeId)} enrolled` });
  }
  protected reject(reason: string) {
    const p = this.selected();
    const x = this.rejecting();
    if (p && x && run(this.toast, () => this.actions.decideApplication(p.id, x.employeeId, false, reason), { success: "Application rejected" })) this.rejecting.set(null);
  }
  protected assign(p: TrainingProgram) {
    const id = this.assignId();
    if (!id) return this.toast.error("Choose someone to assign.");
    if (run(this.toast, () => this.actions.assign(p.id, id), { success: `${this.nameOf(id)} assigned`, description: "Recorded as a professional development activity." })) this.assignId.set("");
  }
  protected attendance(p: TrainingProgram, x: Participant, value: "attended" | "absent") {
    run(this.toast, () => this.actions.recordAttendance(p.id, x.employeeId, value));
  }
  protected openComplete(x: Participant) {
    this.completing.set(x);
    this.certificate.set("");
  }
  protected complete() {
    const p = this.selected();
    const x = this.completing();
    if (p && x && run(this.toast, () => this.actions.complete(p.id, x.employeeId, this.certificate()), { success: "Completion recorded" })) this.completing.set(null);
  }
  protected setStatus(p: TrainingProgram, status: TrainingProgram["status"]) {
    run(this.toast, () => this.actions.setProgramStatus(p.id, status), { success: `Program ${status === "in_progress" ? "started" : status}` });
  }

  // ----- Participation (TRN-04) -------------------------------------------------
  protected readonly pq = signal("");
  protected readonly pFilter = signal("all");
  protected readonly pPage = signal(1);
  protected readonly pFilterOptions = [
    { value: "all", label: "All participation" },
    { value: "completed", label: "Completed" },
    { value: "enrolled", label: "Enrolled, not completed" },
    { value: "assigned", label: "Assigned by HR" },
    { value: "applied", label: "Waiting for approval" },
  ];
  protected readonly participation = computed(() => {
    const s = this.pq().trim().toLowerCase();
    const f = this.pFilter();
    return trainingStore
      .state()
      .flatMap((p) => p.participants.map((x) => ({ program: p, x, employee: this.people.lookup(x.employeeId) })))
      .filter(({ x, employee }) => {
        if (!employee) return false;
        if (s && !fullName(employee).toLowerCase().includes(s) && !employee.id.toLowerCase().includes(s)) return false;
        if (f === "completed") return x.completed;
        if (f === "enrolled") return x.status === "approved" && !x.completed;
        if (f === "assigned") return x.assignedByHr;
        if (f === "applied") return x.status === "applied";
        return x.status !== "rejected";
      })
      .sort((a, b) => b.program.startDate.localeCompare(a.program.startDate) || fullName(a.employee!).localeCompare(fullName(b.employee!)));
  });
  protected readonly pCurrent = computed(() => Math.min(this.pPage(), Math.max(1, Math.ceil(this.participation().length / PAGE))));
  protected readonly pRows = computed(() => this.participation().slice((this.pCurrent() - 1) * PAGE, this.pCurrent() * PAGE));
}
