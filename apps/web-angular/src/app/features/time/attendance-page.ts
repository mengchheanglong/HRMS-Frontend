import { Component, computed, inject, input, output, signal, type OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { LucideCalendarX2, LucideClock3, LucideLogIn, LucideTimerOff, LucideUserCheck } from "@lucide/angular";
import { deptName, OrgData } from "@/data/org";
import { PeopleData } from "@/data/people";
import { formatDate, fullName } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import { attendanceFlags, formatDuration, weekday, WEEKDAYS } from "@/lib/time";
import type { Employee } from "@/lib/types";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { ATTENDANCE_DATES, attendanceStore, scheduleOn, scheduleStore, type AttendanceRecord } from "@/mocks/time";
import { Guarded } from "@/shell/guard";
import { PersonCell } from "@/ui/avatar";
import { DemoTag, StatusBadge, type Tone } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { DetailSheet, FormDialog } from "@/ui/dialog";
import { HrInput, HrSelect, HrTextarea } from "@/ui/form-controls";
import { FormField } from "@/ui/form-field";
import { EmptyState, PageHeader, StatCard } from "@/ui/layout-blocks";
import { Pagination } from "@/ui/pagination";
import { ToastService } from "@/ui/toast";
import { SearchInput, Toolbar } from "@/ui/toolbar";
import { TimeActions, ValidationFailed } from "./time-actions";
import type { Errors } from "./time-rules";

const PAGE = 15;

type RowState = "present" | "late" | "early" | "missing" | "open" | "absent" | "leave" | "holiday" | "unscheduled";
const STATE: Record<RowState, { tone: Tone; label: string }> = {
  present: { tone: "success", label: "Present" },
  late: { tone: "pending", label: "Late" },
  early: { tone: "pending", label: "Left early" },
  missing: { tone: "error", label: "Missing check-out" },
  open: { tone: "info", label: "Checked in" },
  absent: { tone: "error", label: "Absent" },
  leave: { tone: "info", label: "On leave" },
  holiday: { tone: "neutral", label: "Holiday" },
  unscheduled: { tone: "neutral", label: "Not scheduled" },
};

export interface AttendanceRow {
  employee: Employee;
  record: AttendanceRecord | null;
  schedule: { days: number[]; start: string; end: string };
  states: RowState[];
  duration: number | null;
}

/** ATT-03/04: one row per person and date, with flags against the assigned schedule. */
export function attendanceRow(employee: Employee, record: AttendanceRecord | null, date: string, holidays: Set<string>, grace: number): AttendanceRow {
  const schedule = scheduleOn(employee.id, date, scheduleStore.get());
  if (!record) {
    const state: RowState = holidays.has(date) ? "holiday" : "unscheduled";
    return { employee, record, schedule, states: [state], duration: null };
  }
  if (record.status !== "present") return { employee, record, schedule, states: [record.status], duration: null };
  const f = attendanceFlags(record, schedule, DEMO_TODAY, grace);
  const states: RowState[] = [];
  if (f.late) states.push("late");
  if (f.earlyDeparture) states.push("early");
  if (f.missingCheckout) states.push("missing");
  if (!record.checkOut && !f.missingCheckout) states.push("open");
  if (!states.length) states.push("present");
  return { employee, record, schedule, states, duration: f.durationMinutes };
}

/** ATT-05: HR corrects times with a reason; original and revised values are kept. */
@Component({
  selector: "hr-attendance-correction-dialog",
  imports: [FormDialog, FormField, HrInput, HrTextarea, FormsModule],
  template: `
    <hr-form-dialog
      [title]="'Correct attendance · ' + name"
      [description]="formatDate(record().date, 'long') + '. Recorded: in ' + (record().checkIn ?? '—') + ', out ' + (record().checkOut ?? '—') + '. The original stays in the history.'"
      submitLabel="Save correction"
      (submitted)="submit()"
      (closed)="closed.emit()"
    >
      <hr-field fieldId="ac-in" label="Check-in" [error]="errors()['checkIn']" hint="Leave empty to mark absent">
        <input hrInput id="ac-in" type="time" [(ngModel)]="checkIn" [attr.aria-invalid]="errors()['checkIn'] ? true : null" />
      </hr-field>
      <hr-field fieldId="ac-out" label="Check-out" [error]="errors()['checkOut']">
        <input hrInput id="ac-out" type="time" [(ngModel)]="checkOut" [attr.aria-invalid]="errors()['checkOut'] ? true : null" />
      </hr-field>
      <hr-field class="sm:col-span-2" fieldId="ac-reason" label="Reason" [required]="true" [error]="errors()['reason']">
        <textarea hrInput id="ac-reason" rows="2" [(ngModel)]="reason" [attr.aria-invalid]="errors()['reason'] ? true : null"></textarea>
      </hr-field>
    </hr-form-dialog>
  `,
})
export class AttendanceCorrectionDialog implements OnInit {
  readonly record = input.required<AttendanceRecord>();
  readonly employee = input.required<Employee>();
  readonly closed = output<void>();
  private readonly actions = inject(TimeActions);
  private readonly toast = inject(ToastService);
  protected readonly formatDate = formatDate;
  protected name = "";
  protected readonly checkIn = signal("");
  protected readonly checkOut = signal("");
  protected readonly reason = signal("");
  protected readonly errors = signal<Errors>({});

  ngOnInit() {
    this.name = fullName(this.employee());
    this.checkIn.set(this.record().checkIn ?? "");
    this.checkOut.set(this.record().checkOut ?? "");
  }

  protected submit() {
    try {
      this.actions.correctAttendance(this.record().id, { checkIn: this.checkIn() || null, checkOut: this.checkOut() || null, reason: this.reason() });
      this.toast.success("Attendance corrected", { description: "The original and revised times are kept with your reason." });
      this.closed.emit();
    } catch (e) {
      if (e instanceof ValidationFailed) this.errors.set(e.errors);
      else this.toast.error(e instanceof Error ? e.message : "Something went wrong.");
    }
  }
}

/** Daily attendance by date and department (ATT-03, 04, 05, 07). */
@Component({
  selector: "hr-attendance-page",
  imports: [Guarded, PageHeader, DemoTag, StatCard, Toolbar, SearchInput, HrSelect, PersonCell, StatusBadge, Btn, EmptyState, Pagination, DetailSheet, AttendanceCorrectionDialog],
  templateUrl: "./attendance-page.html",
})
export class AttendancePage {
  private readonly people = inject(PeopleData);
  private readonly org = inject(OrgData);
  private readonly session = inject(DemoSession);
  protected readonly isHr = this.session.isHr;
  protected readonly icons = { Present: LucideUserCheck, Late: LucideClock3, Absent: LucideCalendarX2, Missing: LucideTimerOff, Open: LucideLogIn };
  protected readonly state = STATE;
  protected readonly deptName = deptName;
  protected readonly formatDate = formatDate;
  protected readonly formatDuration = formatDuration;
  protected readonly WEEKDAYS = WEEKDAYS;
  protected readonly pageSize = PAGE;
  protected readonly today = DEMO_TODAY;
  protected readonly grace = computed(() => this.org.settings().lateGraceMinutes);

  protected readonly date = signal(DEMO_TODAY);
  protected readonly dept = signal("all");
  protected readonly filter = signal("all");
  protected readonly q = signal("");
  protected readonly page = signal(1);
  protected readonly historyFor = signal<Employee | null>(null);
  protected readonly correcting = signal<{ record: AttendanceRecord; employee: Employee } | null>(null);

  protected readonly dateOptions = [...ATTENDANCE_DATES].reverse().map((d) => ({ value: d, label: d === DEMO_TODAY ? `Today · ${formatDate(d, "dayMonth")}` : formatDate(d, "long") }));
  protected readonly deptOptions = computed(() => [{ value: "all", label: "All departments" }, ...this.org.departments().map((d) => ({ value: d.id, label: d.name }))]);
  protected readonly filterOptions = computed(() => [
    { value: "all", label: "All staff" },
    { value: "late", label: "Late" },
    { value: "early", label: "Left early" },
    { value: this.date() === DEMO_TODAY ? "open" : "missing", label: this.date() === DEMO_TODAY ? "Checked in" : "Missing check-out" },
    { value: "absent", label: "Absent" },
    { value: "leave", label: "On leave" },
    { value: "unscheduled", label: "Not scheduled" },
    { value: "corrected", label: "Corrected" },
  ]);

  private readonly holidays = computed(() => new Set(this.org.settings().holidays.map((h) => h.date)));
  protected readonly holidayName = computed(() => this.org.settings().holidays.find((h) => h.date === this.date())?.name);

  /** Everyone in scope for the date, scheduled or not (ATT-04 distinguishes the cases). */
  protected readonly rows = computed(() => {
    const date = this.date();
    const scope = this.session.departmentScope();
    const grace = this.org.settings().lateGraceMinutes;
    scheduleStore.state();
    const byEmployee = new Map(attendanceStore.state().filter((r) => r.date === date).map((r) => [r.employeeId, r]));
    return this.people
      .active()
      .filter((e) => e.hireDate <= date && (!scope || e.departmentId === scope))
      .map((e) => attendanceRow(e, byEmployee.get(e.id) ?? null, date, this.holidays(), grace));
  });

  protected readonly counts = computed(() => {
    const c = { present: 0, late: 0, absent: 0, leave: 0, missing: 0, open: 0 };
    for (const r of this.rows()) {
      if (r.record?.status === "present") c.present++;
      if (r.states.includes("late")) c.late++;
      if (r.states.includes("absent")) c.absent++;
      if (r.states.includes("leave")) c.leave++;
      if (r.states.includes("missing")) c.missing++;
      if (r.states.includes("open")) c.open++;
    }
    return c;
  });

  protected readonly filtered = computed(() => {
    const s = this.q().trim().toLowerCase();
    const f = this.filter();
    return this.rows()
      .filter((r) => (this.dept() === "all" || r.employee.departmentId === this.dept()) && (!s || fullName(r.employee).toLowerCase().includes(s) || r.employee.id.toLowerCase().includes(s)))
      .filter((r) => f === "all" || (f === "corrected" ? Boolean(r.record?.corrections.length) : r.states.includes(f as RowState)))
      .sort((a, b) => order(a) - order(b) || fullName(a.employee).localeCompare(fullName(b.employee)));
  });
  protected readonly current = computed(() => Math.min(this.page(), Math.max(1, Math.ceil(this.filtered().length / PAGE))));
  protected readonly pageRows = computed(() => this.filtered().slice((this.current() - 1) * PAGE, this.current() * PAGE));

  protected setFilter(sig: { set: (v: string) => void }, value: string) {
    sig.set(value);
    this.page.set(1);
  }
  protected setDate(value: string) {
    this.date.set(value);
    // "Checked in" and "Missing check-out" only make sense for today or past days respectively.
    if (this.filter() === "open" || this.filter() === "missing") this.filter.set("all");
    this.page.set(1);
  }

  protected scheduleText(s: { days: number[]; start: string; end: string }) {
    return `${s.start}–${s.end}`;
  }

  /** ATT-07: the person's records across the demo dates. */
  protected readonly history = computed(() => {
    const e = this.historyFor();
    if (!e) return [];
    const grace = this.org.settings().lateGraceMinutes;
    const records = attendanceStore.state().filter((r) => r.employeeId === e.id);
    return [...ATTENDANCE_DATES].reverse().map((date) => ({ date, row: attendanceRow(e, records.find((r) => r.date === date) ?? null, date, this.holidays(), grace) }));
  });
  protected nameOf(id: string) {
    const p = this.people.lookup(id);
    return p ? fullName(p) : id;
  }
  protected weekdayName(date: string) {
    return WEEKDAYS[weekday(date) - 1];
  }
}

/** Needs-attention first: missing, absent, late, then the rest. */
function order(r: AttendanceRow) {
  const s = r.states;
  return s.includes("missing") ? 0 : s.includes("absent") ? 1 : s.includes("late") || s.includes("early") ? 2 : s.includes("leave") ? 4 : s.includes("unscheduled") || s.includes("holiday") ? 5 : 3;
}
