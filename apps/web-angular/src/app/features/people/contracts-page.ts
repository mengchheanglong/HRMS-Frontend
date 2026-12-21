import { Component, computed, inject, type OnInit, input, output, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { LucideCalendarClock, LucideDynamicIcon, LucideFilePenLine, LucideFilePlus2, LucideFileWarning, LucideLock, LucideRefreshCw } from "@lucide/angular";
import { deptName, OrgData } from "@/data/org";
import { PeopleData } from "@/data/people";
import { daysBetween, formatDate, fullName } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import { addDays } from "@/lib/time";
import type { Contract, Employee } from "@/lib/types";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { Guarded } from "@/shell/guard";
import { PersonCell } from "@/ui/avatar";
import { DemoTag, StatusBadge, type Tone } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { FormDialog } from "@/ui/dialog";
import { HrInput, HrNativeSelect, HrSelect } from "@/ui/form-controls";
import { FormField } from "@/ui/form-field";
import { EmptyState, PageHeader, StatCard } from "@/ui/layout-blocks";
import { Pagination } from "@/ui/pagination";
import { ToastService } from "@/ui/toast";
import { SearchInput, Toolbar } from "@/ui/toolbar";
import { CONTRACT_TYPE } from "./employee-profile";
import { contractStartError } from "./people-rules";

const PAGE = 12;

/** Renew, replace or add a contract without overwriting history (CON-03/04). */
@Component({
  selector: "hr-contract-dialog",
  imports: [FormDialog, FormField, HrInput, HrNativeSelect, FormsModule],
  template: `
    <hr-form-dialog
      [title]="(current ? 'Renew contract · ' : 'Add contract · ') + name"
      [description]="current ? 'Current: ' + types[current.type] + ' from ' + fmt(current.startDate) + (current.endDate ? ' to ' + fmt(current.endDate) : ', no end date') + '.' : 'This employee has no active contract.'"
      [submitLabel]="current ? (replace() ? 'Replace contract' : 'Renew contract') : 'Add contract'"
      (submitted)="submit()"
      (closed)="closed.emit()"
    >
      <hr-field fieldId="ct-type" label="Contract type" [required]="true">
        <select hrInput id="ct-type" [(ngModel)]="type">
          <option value="fixed_term">Fixed-term</option>
          <option value="permanent">Permanent</option>
          <option value="probation">Probation</option>
        </select>
      </hr-field>
      <div class="hidden sm:block"></div>
      <hr-field fieldId="ct-start" label="Start date" [required]="true" [error]="errors()['start']">
        <input hrInput id="ct-start" type="date" [(ngModel)]="start" [attr.aria-invalid]="errors()['start'] ? true : null" />
      </hr-field>
      <hr-field fieldId="ct-end" label="End date" [required]="type() !== 'permanent'" [error]="errors()['end']" [hint]="type() === 'permanent' ? 'Permanent contracts have no end date.' : null">
        @if (type() === "permanent") {
          <input hrInput id="ct-end" type="date" value="" disabled />
        } @else {
          <input hrInput id="ct-end" type="date" [(ngModel)]="end" [attr.aria-invalid]="errors()['end'] ? true : null" />
        }
      </hr-field>
      <hr-field class="sm:col-span-2" fieldId="ct-terms" label="Employment terms" [required]="true" [error]="errors()['terms']" hint="Non-compensation terms only. Pay is configured by payroll.">
        <input hrInput id="ct-terms" [(ngModel)]="terms" [attr.aria-invalid]="errors()['terms'] ? true : null" />
      </hr-field>
      @if (current) {
        <label class="flex items-start gap-2 text-sm sm:col-span-2">
          <input type="checkbox" class="mt-0.5 size-4 accent-[var(--primary)]" [(ngModel)]="replace" />
          <span>
            Replace the current contract
            <span class="block text-xs text-muted-foreground">It ends the day before the new start date. Its record is kept.</span>
          </span>
        </label>
      }
    </hr-form-dialog>
  `,
})
export class ContractDialog implements OnInit {
  readonly employee = input.required<Employee>();
  readonly closed = output<void>();
  private readonly people = inject(PeopleData);
  private readonly session = inject(DemoSession);
  private readonly toast = inject(ToastService);
  protected readonly types = CONTRACT_TYPE;
  protected readonly fmt = (d: string) => formatDate(d);
  protected current: Contract | undefined;
  protected name = "";
  protected readonly type = signal<Contract["type"]>("fixed_term");
  protected readonly start = signal(DEMO_TODAY);
  protected readonly end = signal("");
  protected readonly terms = signal("");
  protected readonly replace = signal(false);
  protected readonly errors = signal<Record<string, string>>({});

  ngOnInit() {
    const e = this.employee();
    this.name = fullName(e);
    this.current = e.contracts.find((c) => c.status === "active");
    const c = this.current;
    this.type.set(c?.type === "permanent" ? "permanent" : "fixed_term");
    this.start.set(c?.endDate ? addDays(c.endDate, 1) : DEMO_TODAY);
    this.end.set(c?.endDate ? addDays(c.endDate, 365) : "");
    this.terms.set(c?.terms ?? (e.employmentType === "full_time" ? "Full-time, 40 hours per week" : "Part-time, as scheduled"));
  }

  protected submit() {
    const e = this.employee();
    const current = this.current;
    const [type, start, end, replace] = [this.type(), this.start(), this.end(), this.replace()];
    const next: Record<string, string> = {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) next["start"] = "Enter a start date";
    if (type !== "permanent" && !end) next["end"] = "Fixed-term and probation contracts need an end date";
    if (type !== "permanent" && end && start && end <= start) next["end"] = "The end date must be after the start date";
    if (this.terms().trim().length < 5) next["terms"] = "Describe the employment terms";
    // CON-04: no two active contracts may overlap for the same assignment.
    const overlap = next["start"] ? null : contractStartError(current, start, replace);
    if (overlap) next["start"] = overlap;
    this.errors.set(next);
    if (Object.keys(next).length) return;
    const contracts: Contract[] = e.contracts.map((c) => (c.id === current?.id ? { ...c, status: "ended", endDate: replace ? addDays(start, -1) : c.endDate } : c));
    contracts.push({ id: `${e.id}-c${e.contracts.length + 1}`, type, startDate: start, endDate: type === "permanent" ? null : end, terms: this.terms().trim(), status: "active" });
    this.people.update(e.id, { contracts }, fullName(this.session.person()));
    this.toast.success(current ? `Contract ${replace ? "replaced" : "renewed"} for ${fullName(e)}` : `Contract added for ${fullName(e)}`, { description: "The previous contract stays in the history." });
    this.closed.emit();
  }
}

/** Contract register with expiry filters and renewals (CON-01, 03, 04, 05). */
@Component({
  selector: "hr-contracts-page",
  imports: [Guarded, PageHeader, DemoTag, StatCard, Toolbar, SearchInput, HrSelect, PersonCell, StatusBadge, Btn, RouterLink, EmptyState, Pagination, ContractDialog, LucideDynamicIcon],
  templateUrl: "./contracts-page.html",
})
export class ContractsPage {
  private readonly people = inject(PeopleData);
  private readonly org = inject(OrgData);
  protected readonly icons = { Signed: LucideFilePenLine, Clock: LucideCalendarClock, Warn: LucideFileWarning, Lock: LucideLock, Renew: LucideRefreshCw, Add: LucideFilePlus2 };
  protected readonly types = CONTRACT_TYPE;
  protected readonly formatDate = formatDate;
  protected readonly deptName = deptName;
  protected readonly pageSize = PAGE;

  protected readonly q = signal("");
  protected readonly dept = signal("all");
  protected readonly type = signal("all");
  protected readonly endWindow = signal("all");
  protected readonly page = signal(1);
  protected readonly dialogFor = signal<Employee | null>(null);
  protected readonly lead = computed(() => this.org.settings().contractReminderDays);

  protected readonly deptOptions = computed(() => [{ value: "all", label: "All departments" }, ...this.org.departments().map((d) => ({ value: d.id, label: d.name }))]);
  protected readonly typeOptions = [
    { value: "all", label: "All types" },
    { value: "permanent", label: "Permanent" },
    { value: "fixed_term", label: "Fixed-term" },
    { value: "probation", label: "Probation" },
    { value: "none", label: "No active contract" },
  ];
  protected readonly windowOptions = [
    { value: "all", label: "Any end date" },
    { value: "30", label: "Ending in 30 days" },
    { value: "60", label: "Ending in 60 days" },
    { value: "90", label: "Ending in 90 days" },
    { value: "365", label: "Ending in 12 months" },
  ];

  protected readonly rows = computed(() =>
    this.people.active().map((e) => {
      const contract = e.contracts.find((c) => c.status === "active") ?? null;
      return { employee: e, contract, days: contract?.endDate ? daysBetween(DEMO_TODAY, contract.endDate) : null };
    }),
  );
  protected readonly filtered = computed(() => {
    const s = this.q().trim().toLowerCase();
    return this.rows()
      .filter(({ employee: e, contract, days }) => {
        if (this.dept() !== "all" && e.departmentId !== this.dept()) return false;
        if (this.type() === "none" && contract) return false;
        if (this.type() !== "all" && this.type() !== "none" && contract?.type !== this.type()) return false;
        if (this.endWindow() !== "all" && (days === null || days < 0 || days > Number(this.endWindow()))) return false;
        return !s || fullName(e).toLowerCase().includes(s) || e.id.toLowerCase().includes(s);
      })
      .sort((a, b) => (a.days ?? 99999) - (b.days ?? 99999) || fullName(a.employee).localeCompare(fullName(b.employee)));
  });
  protected readonly current = computed(() => Math.min(this.page(), Math.max(1, Math.ceil(this.filtered().length / PAGE))));
  protected readonly pageRows = computed(() => this.filtered().slice((this.current() - 1) * PAGE, this.current() * PAGE));
  protected readonly expiring = computed(() => this.rows().filter((r) => r.days !== null && r.days >= 0 && r.days <= this.lead()).length);
  protected readonly missing = computed(() => this.rows().filter((r) => !r.contract).length);

  protected setFilter(sig: { set: (v: string) => void }, value: string) {
    sig.set(value);
    this.page.set(1);
  }
  protected remainingTone(days: number): Tone {
    return days < 0 || days <= 14 ? "error" : days <= 30 ? "pending" : days <= this.lead() ? "info" : "neutral";
  }
}
