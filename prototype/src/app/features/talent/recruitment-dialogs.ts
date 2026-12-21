import { Component, computed, inject, input, output, signal, type OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { OrgData } from "@/data/org";
import { fullName } from "@/lib/format";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { jobStore, type Applicant, type JobOpening } from "@/mocks/talent";
import { FormDialog } from "@/ui/dialog";
import { HrInput, HrNativeSelect, HrTextarea } from "@/ui/form-controls";
import { FormField } from "@/ui/form-field";
import { ToastService } from "@/ui/toast";
import { TalentActions } from "./talent-actions";
import type { Errors } from "./talent-rules";
import { fileMeta, run } from "./talent-shared";

/** REC-01: create or edit a job opening. New jobs start as drafts. */
@Component({
  selector: "hr-job-dialog",
  imports: [FormDialog, FormField, HrInput, HrNativeSelect, HrTextarea, FormsModule],
  template: `
    <hr-form-dialog [title]="job() ? 'Edit ' + job()!.title : 'New job opening'" [description]="job() ? null : 'Saved as a draft. Publish it when it is ready.'" [submitLabel]="job() ? 'Save changes' : 'Save draft'" size="lg" (submitted)="submit()" (closed)="closed.emit()">
      <hr-field class="sm:col-span-2" fieldId="job-title" label="Job title" [required]="true" [error]="errors()['title']" hint='For example "Lecturer, Software Engineering". The part before the comma becomes the position.'>
        <input hrInput id="job-title" [(ngModel)]="title" [attr.aria-invalid]="errors()['title'] ? true : null" />
      </hr-field>
      <hr-field fieldId="job-dept" label="Department" [required]="true" [error]="errors()['departmentId']">
        <select hrInput id="job-dept" [(ngModel)]="departmentId" [attr.aria-invalid]="errors()['departmentId'] ? true : null">
          <option value="">Select department</option>
          @for (d of departments(); track d.id) {
            <option [value]="d.id">{{ d.name }}</option>
          }
        </select>
      </hr-field>
      <hr-field fieldId="job-close" label="Closing date" [error]="errors()['closingDate']" hint="Optional">
        <input hrInput id="job-close" type="date" [(ngModel)]="closingDate" [attr.aria-invalid]="errors()['closingDate'] ? true : null" />
      </hr-field>
      <hr-field fieldId="job-cat" label="Staff category" [required]="true">
        <select hrInput id="job-cat" [(ngModel)]="category">
          <option value="academic">Academic</option>
          <option value="non_academic">Non-academic</option>
        </select>
      </hr-field>
      <hr-field fieldId="job-type" label="Employment type" [required]="true">
        <select hrInput id="job-type" [(ngModel)]="employmentType">
          <option value="full_time">Full-time</option>
          <option value="part_time">Part-time</option>
        </select>
      </hr-field>
      <hr-field class="sm:col-span-2" fieldId="job-desc" label="Description" [required]="true" [error]="errors()['description']">
        <textarea hrInput id="job-desc" rows="4" [(ngModel)]="description" [attr.aria-invalid]="errors()['description'] ? true : null"></textarea>
      </hr-field>
    </hr-form-dialog>
  `,
})
export class JobDialog implements OnInit {
  readonly job = input<JobOpening | undefined>(undefined);
  readonly closed = output<void>();
  private readonly actions = inject(TalentActions);
  private readonly toast = inject(ToastService);
  private readonly org = inject(OrgData);
  protected readonly departments = computed(() => this.org.departments().filter((d) => !d.archived));
  protected readonly title = signal("");
  protected readonly departmentId = signal("");
  protected readonly closingDate = signal("");
  protected readonly category = signal<JobOpening["category"]>("academic");
  protected readonly employmentType = signal<JobOpening["employmentType"]>("full_time");
  protected readonly description = signal("");
  protected readonly errors = signal<Errors>({});

  ngOnInit() {
    const j = this.job();
    if (!j) return;
    this.title.set(j.title);
    this.departmentId.set(j.departmentId);
    this.closingDate.set(j.closingDate ?? "");
    this.category.set(j.category);
    this.employmentType.set(j.employmentType);
    this.description.set(j.description);
  }

  protected submit() {
    const draft = {
      title: this.title(),
      departmentId: this.departmentId(),
      description: this.description(),
      openedDate: this.job()?.openedDate ?? DEMO_TODAY,
      closingDate: this.closingDate() || null,
      category: this.category(),
      employmentType: this.employmentType(),
    };
    if (run(this.toast, () => this.actions.saveJob(this.job()?.id ?? null, draft), { success: this.job() ? "Job updated" : "Draft job saved", onErrors: (e) => this.errors.set(e) })) this.closed.emit();
  }
}

/** REC-02: HR records an applicant for a published job. */
@Component({
  selector: "hr-applicant-dialog",
  imports: [FormDialog, FormField, HrInput, HrNativeSelect, FormsModule],
  template: `
    <hr-form-dialog title="Record applicant" description="For applications received by email, referral or at a job fair. The CV is checked here but not uploaded." submitLabel="Add applicant" size="lg" (submitted)="submit()" (closed)="closed.emit()">
      <hr-field class="sm:col-span-2" fieldId="ap-job" label="Job" [required]="true">
        <select hrInput id="ap-job" [(ngModel)]="jobId">
          @for (j of jobs(); track j.id) {
            <option [value]="j.id">{{ j.title }}</option>
          }
        </select>
      </hr-field>
      <hr-field fieldId="ap-first" label="First name" [required]="true" [error]="errors()['firstName']">
        <input hrInput id="ap-first" [(ngModel)]="firstName" [attr.aria-invalid]="errors()['firstName'] ? true : null" />
      </hr-field>
      <hr-field fieldId="ap-last" label="Last name" [required]="true" [error]="errors()['lastName']">
        <input hrInput id="ap-last" [(ngModel)]="lastName" [attr.aria-invalid]="errors()['lastName'] ? true : null" />
      </hr-field>
      <hr-field fieldId="ap-email" label="Email" [required]="true" [error]="errors()['email']">
        <input hrInput id="ap-email" type="email" [(ngModel)]="email" [attr.aria-invalid]="errors()['email'] ? true : null" />
      </hr-field>
      <hr-field fieldId="ap-phone" label="Phone" [required]="true" [error]="errors()['phone']">
        <input hrInput id="ap-phone" type="tel" [(ngModel)]="phone" [attr.aria-invalid]="errors()['phone'] ? true : null" />
      </hr-field>
      <hr-field fieldId="ap-source" label="Source">
        <select hrInput id="ap-source" [(ngModel)]="source">
          <option value="Referral">Referral</option>
          <option value="Job fair">Job fair</option>
          <option value="Careers page">Careers page</option>
        </select>
      </hr-field>
      <hr-field fieldId="ap-cv" label="CV (PDF)" [required]="true" [error]="errors()['cv']" [hint]="'Up to ' + maxMb() + ' MB'">
        <input id="ap-cv" type="file" accept="application/pdf" (change)="pick($event)" class="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-card file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-muted" />
      </hr-field>
    </hr-form-dialog>
  `,
})
export class ApplicantDialog implements OnInit {
  readonly defaultJobId = input<string | null>(null);
  readonly closed = output<void>();
  private readonly actions = inject(TalentActions);
  private readonly toast = inject(ToastService);
  private readonly org = inject(OrgData);
  protected readonly maxMb = computed(() => this.org.settings().documentMaxMb);
  protected readonly jobs = computed(() => jobStore.state().filter((j) => j.status === "published"));
  protected readonly jobId = signal("");
  protected readonly firstName = signal("");
  protected readonly lastName = signal("");
  protected readonly email = signal("");
  protected readonly phone = signal("");
  protected readonly source = signal<Applicant["source"]>("Referral");
  protected readonly errors = signal<Errors>({});
  private file: File | null = null;

  ngOnInit() {
    const preferred = this.jobs().find((j) => j.id === this.defaultJobId());
    this.jobId.set(preferred?.id ?? this.jobs()[0]?.id ?? "");
  }

  protected pick(e: Event) {
    this.file = (e.target as HTMLInputElement).files?.[0] ?? null;
  }

  protected submit() {
    const draft = { jobId: this.jobId(), firstName: this.firstName(), lastName: this.lastName(), email: this.email(), phone: this.phone(), cv: fileMeta(this.file), source: this.source() };
    let name = "";
    const ok = run(
      this.toast,
      () => {
        const a = this.actions.addApplicant(draft, this.maxMb());
        name = fullName(a);
      },
      { onErrors: (e) => this.errors.set(e) },
    );
    if (ok) {
      this.toast.success(`${name} added`, { description: "Now in the Applied column." });
      this.closed.emit();
    }
  }
}

/** REC-05: one employee record and an onboarding checklist from a hired applicant. */
@Component({
  selector: "hr-convert-dialog",
  imports: [FormDialog, FormField, HrInput, FormsModule],
  template: `
    <hr-form-dialog
      [title]="'Create employee · ' + name"
      description="Creates one employee record from this application and starts the onboarding checklist. Contact, emergency and academic details are completed on the profile afterwards."
      submitLabel="Create employee"
      (submitted)="submit()"
      (closed)="closed.emit()"
    >
      <hr-field fieldId="cv-date" label="Start date" [required]="true" [error]="error()">
        <input hrInput id="cv-date" type="date" [(ngModel)]="hireDate" [attr.aria-invalid]="error() ? true : null" />
      </hr-field>
    </hr-form-dialog>
  `,
})
export class ConvertDialog implements OnInit {
  readonly applicant = input.required<Applicant>();
  readonly closed = output<void>();
  private readonly actions = inject(TalentActions);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  protected name = "";
  protected readonly hireDate = signal("2027-01-11");
  protected readonly error = signal<string | null>(null);

  ngOnInit() {
    this.name = fullName(this.applicant());
  }

  protected submit() {
    if (!this.hireDate()) return this.error.set("Enter the start date");
    let id = "";
    const ok = run(this.toast, () => {
      const { employee, checklist } = this.actions.convertApplicant(this.applicant().id, this.hireDate());
      id = employee.id;
      this.toast.success(`${this.name} is now ${employee.id}`, { description: `Onboarding checklist ${checklist.id} started.` });
    });
    if (ok) {
      this.closed.emit();
      this.router.navigate(["/people/employees", id]);
    }
  }
}
