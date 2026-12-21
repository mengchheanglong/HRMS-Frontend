import { Component, computed, inject, output, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { OrgData } from "@/data/org";
import { DemoSession } from "@/lib/session";
import { formatDays } from "@/lib/time";
import { balanceStore, leaveStore, leaveTypeStore, scheduleOn, scheduleStore } from "@/mocks/time";
import { FormDialog } from "@/ui/dialog";
import { HrInput, HrNativeSelect, HrTextarea } from "@/ui/form-controls";
import { FormField } from "@/ui/form-field";
import { ToastService } from "@/ui/toast";
import { balanceFor, TimeActions, ValidationFailed } from "./time-actions";
import { availableDays, pendingDays, validateLeave, type Errors } from "./time-rules";

/** LV-02: the signed-in person requests their own leave. */
@Component({
  selector: "hr-leave-request-dialog",
  imports: [FormDialog, FormField, HrInput, HrNativeSelect, HrTextarea, FormsModule],
  template: `
    <hr-form-dialog title="Request leave" [description]="'For ' + name() + '. Days are counted against your work schedule and the holiday calendar.'" submitLabel="Submit request" (submitted)="submit()" (closed)="closed.emit()">
      <hr-field class="sm:col-span-2" fieldId="lv-type" label="Leave type" [required]="true" [error]="errors()['typeId']">
        <select hrInput id="lv-type" [(ngModel)]="typeId" [attr.aria-invalid]="errors()['typeId'] ? true : null">
          @for (t of types(); track t.id) {
            <option [value]="t.id">{{ t.label }}</option>
          }
        </select>
      </hr-field>
      <hr-field fieldId="lv-start" label="First day" [required]="true" [error]="errors()['start']">
        <input hrInput id="lv-start" type="date" [ngModel]="start()" (ngModelChange)="setStart($event)" [attr.aria-invalid]="errors()['start'] ? true : null" />
      </hr-field>
      <hr-field fieldId="lv-end" label="Last day" [required]="true" [error]="errors()['end']">
        <input hrInput id="lv-end" type="date" [(ngModel)]="end" [attr.aria-invalid]="errors()['end'] ? true : null" />
      </hr-field>
      <hr-field fieldId="lv-half" label="Duration" [error]="errors()['halfDay']" [hint]="start() !== end() ? 'Half days are for single dates.' : null">
        <select hrInput id="lv-half" [(ngModel)]="halfDay" [disabled]="start() !== end()">
          <option value="">Full day</option>
          <option value="am">Morning only</option>
          <option value="pm">Afternoon only</option>
        </select>
      </hr-field>
      <div class="flex items-end pb-2 text-sm" aria-live="polite">
        @if (preview() > 0) {
          <span>Counts <strong class="font-semibold">{{ formatDays(preview()) }}</strong> of scheduled work</span>
        }
      </div>
      <hr-field class="sm:col-span-2" fieldId="lv-reason" label="Reason" [required]="true" [error]="errors()['reason']">
        <textarea hrInput id="lv-reason" rows="2" [(ngModel)]="reason" [attr.aria-invalid]="errors()['reason'] ? true : null"></textarea>
      </hr-field>
      <hr-field class="sm:col-span-2" fieldId="lv-doc" label="Supporting document (optional)" [error]="docError()" [hint]="'PDF up to ' + maxMb() + ' MB. Checked here but not uploaded in the prototype.'">
        <input id="lv-doc" type="file" accept="application/pdf" (change)="pick($event)" class="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-card file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-muted" />
      </hr-field>
    </hr-form-dialog>
  `,
})
export class LeaveRequestDialog {
  readonly closed = output<void>();
  private readonly session = inject(DemoSession);
  private readonly actions = inject(TimeActions);
  private readonly toast = inject(ToastService);
  private readonly org = inject(OrgData);
  protected readonly formatDays = formatDays;
  protected readonly maxMb = computed(() => this.org.settings().documentMaxMb);
  protected readonly name = computed(() => `${this.session.person().firstName} ${this.session.person().lastName}`);

  protected readonly typeId = signal("annual");
  protected readonly start = signal("2027-01-04");
  protected readonly end = signal("2027-01-04");
  protected readonly halfDay = signal("");
  protected readonly reason = signal("");
  protected readonly errors = signal<Errors>({});
  protected readonly docError = signal<string | null>(null);
  private file: File | null = null;

  protected readonly types = computed(() => {
    const me = this.session.person().id;
    const balances = balanceStore.state();
    const requests = leaveStore.state();
    return leaveTypeStore.state().map((t) => {
      if (!t.paid || t.entitlementDays === null) return { id: t.id, label: `${t.name} · unpaid, no balance` };
      const b = balanceFor(me, t.id, balances) ?? { entitled: t.entitlementDays, used: 0, adjustments: [] };
      return { id: t.id, label: `${t.name} · ${formatDays(availableDays(b, pendingDays(requests, me, t.id)))} available` };
    });
  });

  /** Live day count, so the person sees what will be deducted before submitting. */
  protected readonly preview = computed(() => {
    scheduleStore.state();
    const me = this.session.person().id;
    return validateLeave(
      { employeeId: me, typeId: this.typeId(), start: this.start(), end: this.end(), halfDay: this.half(), reason: "-" },
      { requests: [], type: leaveTypeStore.state().find((t) => t.id === this.typeId()), balance: undefined, schedule: scheduleOn(me, this.start()), holidays: this.org.settings().holidays.map((h) => h.date) },
    ).days;
  });

  private half() {
    const h = this.halfDay();
    return this.start() === this.end() && (h === "am" || h === "pm") ? h : null;
  }

  protected setStart(v: string) {
    // Keep the range valid while picking: moving the start past the end moves the end too.
    if (!this.end() || this.end() < v) this.end.set(v);
    this.start.set(v);
  }

  protected pick(e: Event) {
    this.file = (e.target as HTMLInputElement).files?.[0] ?? null;
    this.docError.set(null);
  }

  protected submit() {
    const f = this.file;
    const docError = f && f.type !== "application/pdf" ? "Attach a PDF file" : f && f.size > this.maxMb() * 1024 * 1024 ? `The file must be ${this.maxMb()} MB or smaller` : null;
    this.docError.set(docError);
    if (docError) return;
    try {
      const created = this.actions.submitLeave({ employeeId: this.session.person().id, typeId: this.typeId(), start: this.start(), end: this.end(), halfDay: this.half(), reason: this.reason() });
      this.toast.success(`${created.id} submitted`, { description: created.assignedTo === "hr" ? "Routed to HR for a decision." : "Routed to your assigned approver." });
      this.closed.emit();
    } catch (e) {
      if (e instanceof ValidationFailed) this.errors.set(e.errors);
      else this.toast.error(e instanceof Error ? e.message : "Something went wrong.");
    }
  }
}
