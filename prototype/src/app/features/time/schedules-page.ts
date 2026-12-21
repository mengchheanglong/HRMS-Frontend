import { Component, computed, inject, input, output, signal, type OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { LucideDynamicIcon, LucidePencil } from "@lucide/angular";
import { deptName, OrgData } from "@/data/org";
import { PeopleData } from "@/data/people";
import { employmentTypeLabel, formatDate, fullName } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import { WEEKDAYS } from "@/lib/time";
import type { Employee } from "@/lib/types";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { scheduleFor, scheduleStore, type Schedule } from "@/mocks/time";
import { Guarded } from "@/shell/guard";
import { PersonCell } from "@/ui/avatar";
import { DemoTag } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { FormDialog } from "@/ui/dialog";
import { HrInput, HrSelect } from "@/ui/form-controls";
import { FormField } from "@/ui/form-field";
import { EmptyState, PageHeader } from "@/ui/layout-blocks";
import { Pagination } from "@/ui/pagination";
import { ToastService } from "@/ui/toast";
import { SearchInput, Toolbar } from "@/ui/toolbar";
import { TimeActions, ValidationFailed } from "./time-actions";
import { validateSchedule, weeklyHours, type Errors } from "./time-rules";

const PAGE = 15;

/** Small Mon–Sun strip; colour is paired with the day letter and an sr-only list. */
@Component({
  selector: "hr-weekday-strip",
  template: `
    <span class="sr-only">{{ label() }}</span>
    <span class="flex gap-0.5" aria-hidden="true">
      @for (d of names; track $index) {
        <span class="grid size-6 place-items-center rounded text-[11px] font-medium" [class]="days().includes($index + 1) ? 'bg-selected text-primary' : 'bg-muted text-slate-400'">{{ d.charAt(0) }}</span>
      }
    </span>
  `,
})
export class WeekdayStrip {
  readonly days = input.required<number[]>();
  protected readonly names = WEEKDAYS;
  protected readonly label = computed(() => this.days().map((d) => WEEKDAYS[d - 1]).join(", "));
}

/** ATT-01: assign fixed workdays and same-day start/end times. */
@Component({
  selector: "hr-schedule-dialog",
  imports: [FormDialog, FormField, HrInput, FormsModule, WeekdayStrip],
  template: `
    <hr-form-dialog [title]="'Work schedule · ' + name" description="Same-day fixed schedules only. Past attendance keeps the schedule it was recorded against." submitLabel="Save schedule" (submitted)="submit()" (closed)="closed.emit()">
      <fieldset class="sm:col-span-2" [attr.aria-describedby]="errors()['days'] ? 'sch-days-error' : null">
        <legend class="mb-1.5 text-sm font-medium">Workdays <span class="text-destructive" aria-hidden="true">*</span></legend>
        <div class="flex flex-wrap gap-1.5">
          @for (d of names; track $index) {
            <label class="flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-selected has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
              <input type="checkbox" class="size-4 accent-[var(--primary)]" [checked]="days().includes($index + 1)" (change)="toggle($index + 1)" />
              {{ d }}
            </label>
          }
        </div>
        @if (errors()["days"]) {
          <p id="sch-days-error" role="alert" class="mt-1.5 text-xs text-destructive">{{ errors()["days"] }}</p>
        }
      </fieldset>
      <hr-field fieldId="sch-start" label="Start time" [required]="true" [error]="errors()['start']">
        <input hrInput id="sch-start" type="time" [(ngModel)]="start" [attr.aria-invalid]="errors()['start'] ? true : null" />
      </hr-field>
      <hr-field fieldId="sch-end" label="End time" [required]="true" [error]="errors()['end']">
        <input hrInput id="sch-end" type="time" [(ngModel)]="end" [attr.aria-invalid]="errors()['end'] ? true : null" />
      </hr-field>
      <hr-field fieldId="sch-eff" label="Effective from" [required]="true" [error]="errors()['effectiveDate']">
        <input hrInput id="sch-eff" type="date" [(ngModel)]="effectiveDate" [attr.aria-invalid]="errors()['effectiveDate'] ? true : null" />
      </hr-field>
      <p class="self-end pb-2 text-sm" aria-live="polite">{{ preview() }}</p>
      @if (history().length) {
        <div class="sm:col-span-2">
          <p class="mb-1.5 text-xs font-medium text-muted-foreground">Previous schedules</p>
          <ul class="space-y-1 text-xs text-muted-foreground">
            @for (h of history(); track $index) {
              <li class="flex items-center gap-2"><hr-weekday-strip [days]="h.days" /> {{ h.start }}–{{ h.end }} · from {{ fmt(h.effectiveDate) }}</li>
            }
          </ul>
        </div>
      }
    </hr-form-dialog>
  `,
})
export class ScheduleDialog implements OnInit {
  readonly employee = input.required<Employee>();
  readonly closed = output<void>();
  private readonly actions = inject(TimeActions);
  private readonly toast = inject(ToastService);
  protected readonly names = WEEKDAYS;
  protected readonly fmt = (d: string) => formatDate(d);
  protected name = "";
  protected readonly days = signal<number[]>([]);
  protected readonly start = signal("08:00");
  protected readonly end = signal("17:00");
  protected readonly effectiveDate = signal("2027-01-04");
  protected readonly errors = signal<Errors>({});
  protected readonly history = signal<Schedule["history"] & object>([]);

  protected readonly preview = computed(() => {
    const draft = { days: this.days(), start: this.start(), end: this.end(), effectiveDate: this.effectiveDate() };
    const e = validateSchedule(draft);
    return e["days"] || e["start"] || e["end"] ? "" : `${weeklyHours(draft)} hours per week`;
  });

  ngOnInit() {
    const s = scheduleFor(this.employee().id);
    this.name = fullName(this.employee());
    this.days.set([...s.days]);
    this.start.set(s.start);
    this.end.set(s.end);
    this.history.set(s.history ?? []);
  }

  protected toggle(day: number) {
    this.days.update((d) => (d.includes(day) ? d.filter((x) => x !== day) : [...d, day].sort()));
  }

  protected submit() {
    try {
      this.actions.assignSchedule(this.employee().id, { days: this.days(), start: this.start(), end: this.end(), effectiveDate: this.effectiveDate() });
      this.toast.success(`Schedule updated for ${this.name}`, { description: "The previous schedule is kept in the history." });
      this.closed.emit();
    } catch (e) {
      if (e instanceof ValidationFailed) this.errors.set(e.errors);
      else this.toast.error(e instanceof Error ? e.message : "Something went wrong.");
    }
  }
}

/** Fixed work schedules per employee (ATT-01). */
@Component({
  selector: "hr-schedules-page",
  imports: [Guarded, PageHeader, DemoTag, Toolbar, SearchInput, HrSelect, PersonCell, Btn, EmptyState, Pagination, WeekdayStrip, ScheduleDialog, LucideDynamicIcon],
  template: `
    <hr-guarded path="/time/schedules" title="Schedules">
      <hr-page-header title="Schedules" [breadcrumbs]="[{ label: 'Time' }, { label: 'Schedules' }]">
        <ng-container description><span>Fixed workdays and hours for each person. Attendance and leave days are counted against these.</span><hr-demo-tag /></ng-container>
      </hr-page-header>
      <section class="card" aria-label="Work schedules">
        <hr-toolbar>
          <hr-search label="Search by name or staff ID" placeholder="Search name or staff ID" [value]="q()" (valueChange)="set(q, $event)" />
          <hr-select class="sm:w-56" label="Department" [options]="deptOptions()" [value]="dept()" (valueChange)="set(dept, $event)" />
          <hr-select class="sm:w-44" label="Employment type" [options]="typeOptions" [value]="type()" (valueChange)="set(type, $event)" />
        </hr-toolbar>
        @if (pageRows().length === 0) {
          <hr-empty title="No staff match these filters" />
        } @else {
          <div class="tbl-wrap">
            <table class="tbl min-w-[900px]">
              <caption class="sr-only">Work schedules</caption>
              <thead>
                <tr>
                  <th scope="col">Employee</th>
                  <th scope="col">Type</th>
                  <th scope="col">Workdays</th>
                  <th scope="col">Hours</th>
                  <th scope="col" class="num">Per week</th>
                  <th scope="col">Effective</th>
                  <th scope="col"><span class="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                @for (r of pageRows(); track r.employee.id) {
                  <tr>
                    <td><hr-person [employee]="r.employee" [sub]="r.employee.position + ' · ' + deptName(r.employee.departmentId)" /></td>
                    <td class="text-slate-600">{{ typeLabel[r.employee.employmentType] }}</td>
                    <td><hr-weekday-strip [days]="r.schedule.days" /></td>
                    <td class="tabular-nums">{{ r.schedule.start }}–{{ r.schedule.end }}</td>
                    <td class="num">{{ weeklyHours(r.schedule) }} h</td>
                    <td>
                      {{ formatDate(r.schedule.effectiveDate) }}
                      @if (r.schedule.effectiveDate > today) {
                        <span class="block text-xs text-pending-fg">Upcoming</span>
                      }
                    </td>
                    <td class="text-right">
                      <button hrBtn variant="ghost" size="sm" (click)="editing.set(r.employee)" [attr.aria-label]="'Edit schedule for ' + r.employee.firstName + ' ' + r.employee.lastName"><svg [lucideIcon]="Pencil"></svg> Edit</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
        <hr-pagination [page]="current()" [pageSize]="pageSize" [total]="filtered().length" noun="staff" (pageChange)="page.set($event)" />
      </section>
      @if (editing(); as e) {
        <hr-schedule-dialog [employee]="e" (closed)="editing.set(null)" />
      }
    </hr-guarded>
  `,
})
export class SchedulesPage {
  private readonly people = inject(PeopleData);
  private readonly org = inject(OrgData);
  protected readonly isHr = inject(DemoSession).isHr;
  protected readonly Pencil = LucidePencil;
  protected readonly deptName = deptName;
  protected readonly formatDate = formatDate;
  protected readonly weeklyHours = weeklyHours;
  protected readonly typeLabel = employmentTypeLabel;
  protected readonly pageSize = PAGE;
  protected readonly today = DEMO_TODAY;

  protected readonly q = signal("");
  protected readonly dept = signal("all");
  protected readonly type = signal("all");
  protected readonly page = signal(1);
  protected readonly editing = signal<Employee | null>(null);
  protected readonly deptOptions = computed(() => [{ value: "all", label: "All departments" }, ...this.org.departments().map((d) => ({ value: d.id, label: d.name }))]);
  protected readonly typeOptions = [
    { value: "all", label: "All types" },
    { value: "full_time", label: "Full-time" },
    { value: "part_time", label: "Part-time" },
  ];

  protected readonly filtered = computed(() => {
    const s = this.q().trim().toLowerCase();
    const schedules = scheduleStore.state();
    return this.people
      .active()
      .filter((e) => (this.dept() === "all" || e.departmentId === this.dept()) && (this.type() === "all" || e.employmentType === this.type()) && (!s || fullName(e).toLowerCase().includes(s) || e.id.toLowerCase().includes(s)))
      .sort((a, b) => fullName(a).localeCompare(fullName(b)))
      .map((e) => ({ employee: e, schedule: scheduleFor(e.id, schedules) }));
  });
  protected readonly current = computed(() => Math.min(this.page(), Math.max(1, Math.ceil(this.filtered().length / PAGE))));
  protected readonly pageRows = computed(() => this.filtered().slice((this.current() - 1) * PAGE, this.current() * PAGE));
  protected set(sig: { set: (v: string) => void }, value: string) {
    sig.set(value);
    this.page.set(1);
  }
}
