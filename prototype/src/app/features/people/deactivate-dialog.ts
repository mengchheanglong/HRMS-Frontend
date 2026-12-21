import { Component, inject, input, output, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { PeopleData } from "@/data/people";
import { fullName } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import type { Employee } from "@/lib/types";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { FormDialog } from "@/ui/dialog";
import { HrInput, HrNativeSelect, HrTextarea } from "@/ui/form-controls";
import { FormField } from "@/ui/form-field";
import { ToastService } from "@/ui/toast";

const REASONS = ["Resignation", "Retirement", "Fixed-term contract ended", "Termination", "Other"];

/** Deactivate without deleting history (EMP-04, EMP-05). Requires a date and reason. */
@Component({
  selector: "hr-deactivate-dialog",
  imports: [FormDialog, FormField, HrInput, HrNativeSelect, HrTextarea, FormsModule],
  template: `
    <hr-form-dialog
      [title]="'Deactivate ' + name() + '?'"
      description="The employee will be marked inactive from the effective date. No records are deleted. In the full system, account access is also removed on that date."
      submitLabel="Deactivate employee"
      [destructive]="true"
      (submitted)="submit()"
      (closed)="closed.emit()"
    >
      <hr-field fieldId="deactivate-date" label="Effective date" [required]="true" [error]="errors()['date']">
        <input hrInput id="deactivate-date" type="date" [(ngModel)]="date" [attr.aria-invalid]="errors()['date'] ? true : null" />
      </hr-field>
      <hr-field fieldId="deactivate-reason" label="Reason" [required]="true" [error]="errors()['reason']">
        <select hrInput id="deactivate-reason" [(ngModel)]="reason" [attr.aria-invalid]="errors()['reason'] ? true : null">
          <option value="">Select a reason</option>
          @for (r of reasons; track r) {
            <option [value]="r">{{ r }}</option>
          }
        </select>
      </hr-field>
      <hr-field class="sm:col-span-2" fieldId="deactivate-note" label="Notes" [required]="reason() === 'Other'" [error]="errors()['note']">
        <textarea hrInput id="deactivate-note" rows="3" [(ngModel)]="note" [attr.aria-invalid]="errors()['note'] ? true : null"></textarea>
      </hr-field>
    </hr-form-dialog>
  `,
})
export class DeactivateDialog {
  readonly employee = input.required<Employee>();
  readonly closed = output<void>();
  private readonly people = inject(PeopleData);
  private readonly session = inject(DemoSession);
  private readonly toast = inject(ToastService);
  protected readonly reasons = REASONS;
  protected readonly date = signal(DEMO_TODAY);
  protected readonly reason = signal("");
  protected readonly note = signal("");
  protected readonly errors = signal<Record<string, string>>({});
  protected name() {
    return fullName(this.employee());
  }

  protected submit() {
    const e = this.employee();
    const next: Record<string, string> = {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(this.date())) next["date"] = "Enter the effective date";
    else if (this.date() < e.hireDate) next["date"] = "The effective date can't be before the hire date";
    if (!this.reason()) next["reason"] = "Choose a reason";
    if (this.reason() === "Other" && this.note().trim().length < 5) next["note"] = "Describe the reason (at least 5 characters)";
    this.errors.set(next);
    if (Object.keys(next).length) return;
    try {
      const note = this.note().trim();
      const label = this.reason() === "Other" ? note : note ? `${this.reason()} — ${note}` : this.reason();
      this.people.setStatus(e.id, "inactive", this.date(), label, fullName(this.session.person()));
      this.toast.success(`${fullName(e)} is now inactive`, { description: "Employment, attendance, leave and payroll history are retained." });
      this.closed.emit();
    } catch (err) {
      this.toast.error("Couldn't deactivate", { description: err instanceof Error ? err.message : "Please try again." });
    }
  }
}
