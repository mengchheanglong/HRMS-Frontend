import { Component, computed, inject, input, output, signal, type OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { LucideClipboardCheck, LucideDynamicIcon, LucideFlag, LucidePlus, LucideTrash2, LucideUserCheck, LucideUsers } from "@lucide/angular";
import { deptName } from "@/data/org";
import { PeopleData } from "@/data/people";
import { formatDate, fullName } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { cycleStore, planStore, reviewStore, weightedScore, type ImprovementPlan, type Review, type ReviewCycle } from "@/mocks/talent";
import { Guarded } from "@/shell/guard";
import { PersonCell } from "@/ui/avatar";
import { DemoTag, RequestStatus, StatusBadge, type Tone } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { DetailSheet, FormDialog } from "@/ui/dialog";
import { HrInput, HrNativeSelect, HrSelect, HrTextarea } from "@/ui/form-controls";
import { FormField } from "@/ui/form-field";
import { EmptyState, PageHeader, StatCard } from "@/ui/layout-blocks";
import { Pagination } from "@/ui/pagination";
import { TabPanel, Tabs } from "@/ui/tabs";
import { ToastService } from "@/ui/toast";
import { SearchInput, Toolbar } from "@/ui/toolbar";
import { TalentActions } from "./talent-actions";
import type { Errors } from "./talent-rules";
import { run } from "./talent-shared";

const PAGE = 15;
type ReviewState = "not_started" | "self" | "manager" | "finalized";
const STATE: Record<ReviewState, { tone: Tone; label: string }> = {
  not_started: { tone: "neutral", label: "Not started" },
  self: { tone: "info", label: "Self-evaluation in" },
  manager: { tone: "pending", label: "Ready to finalize" },
  finalized: { tone: "success", label: "Finalized" },
};
export const reviewState = (r: Review): ReviewState => (r.finalized ? "finalized" : r.manager ? "manager" : r.self ? "self" : "not_started");

/** PERF-01/02: a cycle with dates, criteria and weights that total 100%. */
@Component({
  selector: "hr-cycle-dialog",
  imports: [FormDialog, FormField, HrInput, FormsModule, LucideDynamicIcon],
  template: `
    <hr-form-dialog title="New review cycle" description="All active staff hired before the start date take part. Reviewers are department heads, or HR for heads." submitLabel="Create cycle" size="lg" (submitted)="submit()" (closed)="closed.emit()">
      <hr-field class="sm:col-span-2" fieldId="cy-name" label="Name" [required]="true" [error]="errors()['name']">
        <input hrInput id="cy-name" [(ngModel)]="name" [attr.aria-invalid]="errors()['name'] ? true : null" />
      </hr-field>
      <hr-field fieldId="cy-start" label="Start date" [required]="true" [error]="errors()['startDate']">
        <input hrInput id="cy-start" type="date" [(ngModel)]="startDate" />
      </hr-field>
      <hr-field fieldId="cy-self" label="Self-evaluation due" [required]="true" [error]="errors()['selfDue']">
        <input hrInput id="cy-self" type="date" [(ngModel)]="selfDue" />
      </hr-field>
      <hr-field fieldId="cy-mgr" label="Manager review due" [required]="true" [error]="errors()['managerDue']">
        <input hrInput id="cy-mgr" type="date" [(ngModel)]="managerDue" />
      </hr-field>
      <label class="flex items-center gap-2 self-end pb-2 text-sm">
        <input type="checkbox" class="size-4 accent-[var(--primary)]" [(ngModel)]="weighted" /> Weighted scoring
      </label>
      <fieldset class="sm:col-span-2">
        <legend class="mb-1.5 text-sm font-medium">Criteria</legend>
        <ul class="space-y-2">
          @for (c of criteria(); track $index) {
            <li class="flex items-center gap-2">
              <input hrInput [attr.aria-label]="'Criterion ' + ($index + 1) + ' name'" [ngModel]="c.name" (ngModelChange)="setName($index, $event)" [name]="'cn' + $index" />
              @if (weighted()) {
                <span class="flex items-center gap-1">
                  <input hrInput class="w-20 text-right" type="number" min="1" max="100" step="1" [attr.aria-label]="'Criterion ' + ($index + 1) + ' weight, percent'" [ngModel]="c.weight" (ngModelChange)="setWeight($index, $event)" [name]="'cw' + $index" />
                  <span class="text-sm text-muted-foreground">%</span>
                </span>
              }
              <button type="button" class="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted" (click)="remove($index)" [attr.aria-label]="'Remove criterion ' + ($index + 1)"><svg [lucideIcon]="Trash" class="size-4"></svg></button>
            </li>
          }
        </ul>
        <div class="mt-2 flex items-center justify-between text-sm">
          <button type="button" class="inline-flex items-center gap-1 text-primary" (click)="add()"><svg [lucideIcon]="Plus" class="size-4"></svg> Add criterion</button>
          @if (weighted()) {
            <span [class]="total() === 100 ? 'text-success-fg' : 'text-destructive'" aria-live="polite">Total {{ total() }}%</span>
          }
        </div>
        @if (errors()["criteria"]) {
          <p role="alert" class="mt-1.5 text-xs text-destructive">{{ errors()["criteria"] }}</p>
        }
      </fieldset>
    </hr-form-dialog>
  `,
})
export class CycleDialog {
  readonly closed = output<void>();
  private readonly actions = inject(TalentActions);
  private readonly toast = inject(ToastService);
  protected readonly Trash = LucideTrash2;
  protected readonly Plus = LucidePlus;
  protected readonly name = signal("2027 mid-year review");
  protected readonly startDate = signal("2027-06-01");
  protected readonly selfDue = signal("2027-06-20");
  protected readonly managerDue = signal("2027-06-30");
  protected readonly weighted = signal(true);
  protected readonly criteria = signal([
    { name: "Quality of work / teaching", weight: 50 },
    { name: "Goals and KPIs achieved", weight: 30 },
    { name: "Collaboration and service", weight: 20 },
  ]);
  protected readonly total = computed(() => this.criteria().reduce((n, c) => n + (Number(c.weight) || 0), 0));
  protected readonly errors = signal<Errors>({});
  protected setName(i: number, v: string) {
    this.criteria.update((list) => list.map((c, n) => (n === i ? { ...c, name: v } : c)));
  }
  protected setWeight(i: number, v: number) {
    this.criteria.update((list) => list.map((c, n) => (n === i ? { ...c, weight: Number(v) } : c)));
  }
  protected add() {
    this.criteria.update((list) => [...list, { name: "", weight: 0 }]);
  }
  protected remove(i: number) {
    this.criteria.update((list) => list.filter((_, n) => n !== i));
  }
  protected submit() {
    let count = 0;
    const ok = run(
      this.toast,
      () => (count = this.actions.createCycle({ name: this.name(), startDate: this.startDate(), selfDue: this.selfDue(), managerDue: this.managerDue() }, this.criteria(), this.weighted()).participants),
      { onErrors: (e) => this.errors.set(e) },
    );
    if (ok) {
      this.toast.success("Review cycle created", { description: `${count} staff take part.` });
      this.closed.emit();
    }
  }
}

/** PERF-03: the assigned reviewer scores every criterion 1–5 with a comment. */
@Component({
  selector: "hr-score-dialog",
  imports: [FormDialog, FormField, HrTextarea, FormsModule],
  template: `
    <hr-form-dialog [title]="'Manager review · ' + name" [description]="cycle().name + '. Scores: 1 needs improvement, 3 meets expectations, 5 outstanding.'" submitLabel="Submit review" size="lg" (submitted)="submit()" (closed)="closed.emit()">
      @for (c of cycle().criteria; track c.id) {
        <fieldset class="sm:col-span-2" [attr.aria-describedby]="errors()[c.id] ? 'sc-err-' + c.id : null">
          <legend class="mb-1 flex w-full justify-between text-sm font-medium">
            <span>{{ c.name }}</span>
            @if (cycle().weighted) {
              <span class="font-normal text-muted-foreground">{{ c.weight }}%</span>
            }
          </legend>
          <div class="flex gap-1.5">
            @for (n of [1, 2, 3, 4, 5]; track n) {
              <label class="grid size-9 cursor-pointer place-items-center rounded-lg border text-sm has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
                <input type="radio" class="sr-only" [name]="'score-' + c.id" [value]="n" [checked]="scores()[c.id] === n" (change)="setScore(c.id, n)" />
                {{ n }}
              </label>
            }
            @if (self()?.scores?.[c.id]; as s) {
              <span class="self-center pl-2 text-xs text-muted-foreground">Self: {{ s }}</span>
            }
          </div>
          @if (errors()[c.id]) {
            <p [id]="'sc-err-' + c.id" role="alert" class="mt-1 text-xs text-destructive">{{ errors()[c.id] }}</p>
          }
        </fieldset>
      }
      <hr-field class="sm:col-span-2" fieldId="sc-comment" label="Comments" [required]="true" [error]="errors()['comment']">
        <textarea hrInput id="sc-comment" rows="3" [(ngModel)]="comment" [attr.aria-invalid]="errors()['comment'] ? true : null"></textarea>
      </hr-field>
    </hr-form-dialog>
  `,
})
export class ScoreDialog implements OnInit {
  readonly review = input.required<Review>();
  readonly cycle = input.required<ReviewCycle>();
  readonly closed = output<void>();
  private readonly people = inject(PeopleData);
  private readonly actions = inject(TalentActions);
  private readonly toast = inject(ToastService);
  protected name = "";
  protected readonly scores = signal<Record<string, number | null>>({});
  protected readonly comment = signal("");
  protected readonly errors = signal<Errors>({});
  protected readonly self = computed(() => this.review().self);
  ngOnInit() {
    const p = this.people.lookup(this.review().employeeId);
    this.name = p ? fullName(p) : "";
    const existing = this.review().manager;
    this.scores.set(Object.fromEntries(this.cycle().criteria.map((c) => [c.id, existing?.scores[c.id] ?? null])));
    this.comment.set(existing?.comment ?? "");
  }
  protected setScore(id: string, n: number) {
    this.scores.update((s) => ({ ...s, [id]: n }));
  }
  protected submit() {
    if (run(this.toast, () => this.actions.submitManagerReview(this.review().id, this.scores(), this.comment()), { success: "Manager review submitted", description: "It can now be finalized.", onErrors: (e) => this.errors.set(e) })) this.closed.emit();
  }
}

/** PERF-06: an improvement plan with an objective and due date. */
@Component({
  selector: "hr-plan-dialog",
  imports: [FormDialog, FormField, HrInput, HrNativeSelect, HrTextarea, FormsModule],
  template: `
    <hr-form-dialog title="New improvement plan" description="Visible to the employee, their reviewer and HR." submitLabel="Create plan" (submitted)="submit()" (closed)="closed.emit()">
      <hr-field class="sm:col-span-2" fieldId="pl-emp" label="Employee" [required]="true" [error]="errors()['employeeId']">
        <select hrInput id="pl-emp" [(ngModel)]="employeeId">
          <option value="">Select employee</option>
          @for (e of candidates(); track e.id) {
            <option [value]="e.id">{{ e.label }}</option>
          }
        </select>
      </hr-field>
      <hr-field class="sm:col-span-2" fieldId="pl-obj" label="Objective" [required]="true" [error]="errors()['objective']">
        <textarea hrInput id="pl-obj" rows="2" [(ngModel)]="objective" [attr.aria-invalid]="errors()['objective'] ? true : null"></textarea>
      </hr-field>
      <hr-field fieldId="pl-due" label="Due date" [required]="true" [error]="errors()['dueDate']">
        <input hrInput id="pl-due" type="date" [(ngModel)]="dueDate" [attr.aria-invalid]="errors()['dueDate'] ? true : null" />
      </hr-field>
    </hr-form-dialog>
  `,
})
export class PlanDialog {
  readonly closed = output<void>();
  private readonly people = inject(PeopleData);
  private readonly actions = inject(TalentActions);
  private readonly toast = inject(ToastService);
  protected readonly employeeId = signal("");
  protected readonly objective = signal("");
  protected readonly dueDate = signal("2027-03-31");
  protected readonly errors = signal<Errors>({});
  protected readonly candidates = computed(() =>
    this.people
      .active()
      .filter((e) => this.actions.planRight(e.id))
      .sort((a, b) => fullName(a).localeCompare(fullName(b)))
      .map((e) => ({ id: e.id, label: `${fullName(e)} · ${deptName(e.departmentId)}` })),
  );
  protected submit() {
    if (run(this.toast, () => this.actions.addPlan({ employeeId: this.employeeId(), objective: this.objective(), dueDate: this.dueDate() }), { success: "Improvement plan created", onErrors: (e) => this.errors.set(e) })) this.closed.emit();
  }
}

/** Review cycles, manager reviews, finalization, history and improvement plans (PERF-01..06). */
@Component({
  selector: "hr-performance-page",
  imports: [
    Guarded,
    PageHeader,
    DemoTag,
    Btn,
    Tabs,
    TabPanel,
    StatCard,
    Toolbar,
    SearchInput,
    HrSelect,
    PersonCell,
    RequestStatus,
    StatusBadge,
    EmptyState,
    Pagination,
    DetailSheet,
    CycleDialog,
    ScoreDialog,
    PlanDialog,
    FormsModule,
    LucideDynamicIcon,
  ],
  templateUrl: "./performance-page.html",
})
export class PerformancePage {
  private readonly people = inject(PeopleData);
  private readonly session = inject(DemoSession);
  protected readonly actions = inject(TalentActions);
  private readonly toast = inject(ToastService);
  protected readonly isHr = this.session.isHr;
  protected readonly icons = { Plus: LucidePlus, Users: LucideUsers, Self: LucideUserCheck, Review: LucideClipboardCheck, Flag: LucideFlag };
  protected readonly state = STATE;
  protected readonly reviewState = reviewState;
  protected readonly formatDate = formatDate;
  protected readonly deptName = deptName;
  protected readonly pageSize = PAGE;
  protected readonly today = DEMO_TODAY;

  protected readonly tab = signal("reviews");
  protected readonly tabs = computed(() => [
    { value: "reviews", label: this.isHr() ? "Reviews" : "My team's reviews" },
    { value: "plans", label: "Improvement plans", count: this.plans().filter((p) => p.status === "open").length },
  ]);
  protected readonly creatingCycle = signal(false);
  protected readonly scoring = signal<Review | null>(null);
  protected readonly creatingPlan = signal(false);

  // ----- Cycles and reviews ---------------------------------------------------
  /** Default to the open cycle that has started most recently, so a future cycle does not hide the current one. */
  protected readonly cycleId = signal(
    [...cycleStore.get()].filter((c) => c.status === "open" && c.startDate <= DEMO_TODAY).sort((a, b) => b.startDate.localeCompare(a.startDate))[0]?.id ?? cycleStore.get()[0].id,
  );
  protected readonly cycleOptions = computed(() => cycleStore.state().map((c) => ({ value: c.id, label: `${c.name}${c.status === "closed" ? " (closed)" : ""}` })));
  protected readonly cycle = computed(() => cycleStore.state().find((c) => c.id === this.cycleId())!);
  protected readonly q = signal("");
  protected readonly statusFilter = signal("all");
  protected readonly page = signal(1);
  protected readonly statusOptions = [
    { value: "all", label: "All statuses" },
    { value: "not_started", label: "Not started" },
    { value: "self", label: "Self-evaluation in" },
    { value: "manager", label: "Ready to finalize" },
    { value: "finalized", label: "Finalized" },
  ];

  /** HR sees every review; a manager sees the reviews they are assigned (PERF-05, mock). */
  protected readonly scoped = computed(() => {
    const me = this.session.person().id;
    return reviewStore.state().filter((r) => r.cycleId === this.cycleId() && (this.isHr() || r.reviewerId === me));
  });
  protected readonly counts = computed(() => {
    const list = this.scoped();
    return { total: list.length, self: list.filter((r) => r.self).length, manager: list.filter((r) => r.manager).length, finalized: list.filter((r) => r.finalized).length };
  });
  protected readonly filtered = computed(() => {
    const s = this.q().trim().toLowerCase();
    return this.scoped()
      .map((r) => ({ review: r, employee: this.people.lookup(r.employeeId) }))
      .filter(({ review, employee }) => employee && (this.statusFilter() === "all" || reviewState(review) === this.statusFilter()) && (!s || fullName(employee).toLowerCase().includes(s) || employee.id.toLowerCase().includes(s)))
      .sort((a, b) => ["manager", "self", "not_started", "finalized"].indexOf(reviewState(a.review)) - ["manager", "self", "not_started", "finalized"].indexOf(reviewState(b.review)) || fullName(a.employee!).localeCompare(fullName(b.employee!)));
  });
  protected readonly current = computed(() => Math.min(this.page(), Math.max(1, Math.ceil(this.filtered().length / PAGE))));
  protected readonly pageRows = computed(() => this.filtered().slice((this.current() - 1) * PAGE, this.current() * PAGE));
  protected set(sig: { set: (v: string) => void }, v: string) {
    sig.set(v);
    this.page.set(1);
  }
  protected score(r: Review, source: "self" | "manager" = "manager") {
    const s = weightedScore(r, this.cycle(), source);
    return s === null ? "—" : s.toFixed(2);
  }
  protected reviewerName(id: string) {
    if (id === "hr") return "HR";
    const p = this.people.lookup(id);
    return p ? fullName(p) : id;
  }

  protected readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(() => reviewStore.state().find((r) => r.id === this.selectedId()) ?? null);
  protected selectedCycle(r: Review) {
    return cycleStore.state().find((c) => c.id === r.cycleId)!;
  }
  protected canFinalize(r: Review) {
    const me = this.session.person().id;
    return Boolean(r.manager && !r.finalized && r.employeeId !== me && (this.isHr() || r.reviewerId === me));
  }
  protected finalize(r: Review) {
    run(this.toast, () => this.actions.finalizeReview(r.id), { success: "Review finalized", description: "The employee can now see the result." });
  }
  protected closeCycle() {
    run(this.toast, () => this.actions.closeCycle(this.cycleId()), { success: "Cycle closed", description: "Reviews can no longer be scored. Finalized results stay visible." });
  }
  /** Past finalized reviews for the same person (PERF-05). */
  protected pastReviews(r: Review) {
    return reviewStore
      .state()
      .filter((x) => x.employeeId === r.employeeId && x.id !== r.id && x.finalized)
      .map((x) => {
        const c = cycleStore.state().find((y) => y.id === x.cycleId)!;
        return { id: x.id, cycle: c.name, score: weightedScore(x, c)?.toFixed(2) ?? "—", date: x.finalized!.date };
      });
  }

  // ----- Plans ------------------------------------------------------------------
  protected readonly plans = computed(() => planStore.state().filter((p) => this.isHr() || this.actions.planRight(p.employeeId)));
  protected readonly editingPlan = signal<string | null>(null);
  protected readonly planProgress = signal(0);
  protected openProgress(p: ImprovementPlan) {
    this.editingPlan.set(p.id);
    this.planProgress.set(p.progress);
  }
  protected saveProgress(p: ImprovementPlan) {
    if (run(this.toast, () => this.actions.updatePlan(p.id, Number(this.planProgress())), { success: Number(this.planProgress()) >= 100 ? "Plan completed" : "Progress updated" })) this.editingPlan.set(null);
  }
  protected person(id: string) {
    return this.people.lookup(id);
  }
}
