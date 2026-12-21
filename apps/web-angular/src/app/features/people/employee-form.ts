import { Component, computed, DestroyRef, inject, input, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormControl, FormGroup, ReactiveFormsModule, type AbstractControl, type ValidationErrors } from "@angular/forms";
import { Router } from "@angular/router";
import { OrgData } from "@/data/org";
import { PeopleData } from "@/data/people";
import { fullName } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import type { Employee, EmploymentType, LecturerRank, StaffCategory } from "@/lib/types";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { MockApiError } from "@/mocks/store";
import { Btn } from "@/ui/button";
import { ConfirmDialog } from "@/ui/dialog";
import { HrInput, HrNativeSelect } from "@/ui/form-controls";
import { FormField, FormSection } from "@/ui/form-field";
import { EmptyState, ForbiddenState, PageHeader } from "@/ui/layout-blocks";
import { ToastService } from "@/ui/toast";

const RANKS: LecturerRank[] = ["Assistant Lecturer", "Lecturer", "Senior Lecturer", "Associate Professor"];
const PHONE = /^\+?[0-9][0-9 ()-]{7,19}$/;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Required after trimming, with a custom message. */
const req = (message: string) => (c: AbstractControl): ValidationErrors | null => (String(c.value ?? "").trim() ? null : { msg: message });
const pattern = (re: RegExp, message: string) => (c: AbstractControl): ValidationErrors | null => (!c.value || re.test(String(c.value).trim()) ? null : { msg: message });
const max = (n: number) => (c: AbstractControl): ValidationErrors | null => (String(c.value ?? "").trim().length <= n ? null : { msg: `Use ${n} characters or fewer` });

/** Academic details are only required for academic staff (ACAD-01). */
function academicRequired(group: AbstractControl): ValidationErrors | null {
  const g = group as FormGroup;
  if (g.get("category")?.value !== "academic") {
    g.get("rank")?.setErrors(null);
    g.get("rankEffectiveDate")?.setErrors(null);
    return null;
  }
  g.get("rank")?.setErrors(g.get("rank")?.value ? null : { msg: "Choose a lecturer rank" });
  g.get("rankEffectiveDate")?.setErrors(ISO.test(g.get("rankEffectiveDate")?.value ?? "") ? null : { msg: "Enter the rank effective date" });
  return null;
}

function buildForm(e?: Employee) {
  const text = (value: string, ...validators: ((c: AbstractControl) => ValidationErrors | null)[]) => new FormControl(value, { nonNullable: true, validators });
  return new FormGroup(
    {
      firstName: text(e?.firstName ?? "", req("Enter a first name"), max(60)),
      lastName: text(e?.lastName ?? "", req("Enter a last name"), max(60)),
      nameKh: text(e?.nameKh ?? "", max(80)),
      email: text(e?.email ?? "", req("Enter a work email"), pattern(EMAIL, "Enter a valid email address")),
      phone: text(e?.phone ?? "", req("Enter a valid phone number, e.g. +855 12 345 678"), pattern(PHONE, "Enter a valid phone number, e.g. +855 12 345 678")),
      address: text(e?.address ?? "", max(160)),
      emergencyName: text(e?.emergencyContact.name ?? "", req("Enter a contact name")),
      emergencyRelationship: text(e?.emergencyContact.relationship ?? "", req("Enter the relationship")),
      emergencyPhone: text(e?.emergencyContact.phone ?? "", req("Enter a valid phone number"), pattern(PHONE, "Enter a valid phone number")),
      departmentId: text(e?.departmentId ?? "", req("Choose a department")),
      position: text(e?.position ?? "", (c) => (String(c.value).trim().length >= 2 ? null : { msg: "Enter a position" })),
      category: text(e?.category ?? "academic"),
      employmentType: text(e?.employmentType ?? "full_time"),
      hireDate: text(e?.hireDate ?? DEMO_TODAY, pattern(ISO, "Enter a valid date"), req("Enter a valid date")),
      rank: text(e?.academic?.rank ?? ""),
      rankEffectiveDate: text(e?.academic?.rankEffectiveDate ?? DEMO_TODAY),
    },
    { validators: academicRequired },
  );
}

/** Create or update an employee profile (EMP-01, ORG-02, ACAD-01). HR only. */
@Component({
  selector: "hr-employee-form",
  imports: [ReactiveFormsModule, PageHeader, ForbiddenState, EmptyState, FormSection, FormField, HrInput, HrNativeSelect, Btn, ConfirmDialog],
  templateUrl: "./employee-form.html",
})
export class EmployeeForm implements OnInit {
  readonly mode = input<"create" | "edit">("create");
  /** Route parameter in edit mode. */
  readonly id = input<string>("");

  private readonly people = inject(PeopleData);
  private readonly org = inject(OrgData);
  private readonly session = inject(DemoSession);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly ranks = RANKS;
  protected readonly fullName = fullName;
  protected readonly isHr = this.session.isHr;
  protected readonly employee = computed(() => (this.mode() === "edit" ? this.people.find(this.id()).employee : undefined));
  protected readonly departments = computed(() => this.org.departments().filter((d) => !d.archived));
  protected readonly positions = computed(() => [...new Set(this.people.all().map((e) => e.position))].sort());
  protected readonly crumbs = [{ label: "People" }, { label: "Employees", href: "/people/employees" }];

  protected form = buildForm();
  protected readonly category = signal<string>("academic");
  private readonly destroyRef = inject(DestroyRef);
  protected previewId = "";
  protected readonly submitted = signal(false);
  protected readonly confirmLeave = signal(false);
  private saved = false;

  private readonly beforeUnload = (e: BeforeUnloadEvent) => {
    if (this.form.dirty && !this.saved) e.preventDefault();
  };

  constructor() {
    window.addEventListener("beforeunload", this.beforeUnload);
    this.destroyRef.onDestroy(() => window.removeEventListener("beforeunload", this.beforeUnload));
  }

  ngOnInit() {
    // Inputs are available here, so the form starts from the record being edited.
    this.form = buildForm(this.employee());
    this.previewId = this.mode() === "create" ? this.people.nextStaffId() : (this.employee()?.id ?? "");
    this.category.set(this.form.controls.category.value);
    this.form.controls.category.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((v) => this.category.set(v));
  }

  protected cancelHref() {
    const e = this.employee();
    return this.mode() === "edit" && e ? `/people/employees/${e.id}` : "/people/employees";
  }

  /** Error text for a control: shown after it is touched or after a submit attempt. */
  protected err(name: keyof typeof this.form.controls): string | null {
    const c = this.form.controls[name];
    if (!c.invalid || !(c.touched || this.submitted())) return null;
    return (c.errors?.["msg"] as string) ?? null;
  }

  protected cancel() {
    if (this.form.dirty) this.confirmLeave.set(true);
    else this.router.navigateByUrl(this.cancelHref());
  }

  protected discard() {
    this.saved = true;
    this.router.navigateByUrl(this.cancelHref());
  }

  protected submit() {
    this.submitted.set(true);
    this.form.updateValueAndValidity();
    if (this.form.invalid) {
      // Move focus to the first field with an error.
      queueMicrotask(() => (document.querySelector("form [aria-invalid='true']") as HTMLElement | null)?.focus());
      return;
    }
    const v = this.form.getRawValue();
    const employee = this.employee();
    const recordedBy = fullName(this.session.person());
    const base = {
      firstName: v.firstName.trim(),
      lastName: v.lastName.trim(),
      nameKh: v.nameKh.trim() || undefined,
      email: v.email.trim(),
      phone: v.phone.trim(),
      address: v.address.trim(),
      departmentId: v.departmentId,
      position: v.position.trim(),
      category: v.category as StaffCategory,
      employmentType: v.employmentType as EmploymentType,
      hireDate: v.hireDate,
      emergencyContact: { name: v.emergencyName.trim(), relationship: v.emergencyRelationship.trim(), phone: v.emergencyPhone.trim() },
    };
    const academic =
      v.category === "academic"
        ? {
            qualifications: employee?.academic?.qualifications ?? [],
            subjects: employee?.academic?.subjects ?? [],
            certifications: employee?.academic?.certifications ?? [],
            rank: v.rank as LecturerRank,
            rankEffectiveDate: v.rankEffectiveDate,
          }
        : undefined;
    try {
      if (this.mode() === "create") {
        const created = this.people.create({
          ...base,
          academic,
          status: "active",
          attendanceToday: "not_scheduled",
          statusHistory: [{ effectiveDate: v.hireDate, status: "active", reason: "Hired", recordedBy }],
          assignments: [{ effectiveDate: v.hireDate, departmentId: v.departmentId, position: base.position, note: "Initial assignment" }],
          contracts: [],
          documents: [],
        });
        this.saved = true;
        this.toast.success(`${fullName(created)} added as ${created.id}`, { description: "Saved in this browser session only (demo data)." });
        this.router.navigate(["/people/employees", created.id]);
      } else if (employee) {
        this.people.update(employee.id, { ...base, academic }, recordedBy);
        this.saved = true;
        this.toast.success("Profile updated", { description: "Saved in this browser session only (demo data)." });
        this.router.navigate(["/people/employees", employee.id]);
      }
    } catch (error) {
      if (error instanceof MockApiError && error.code === "EMAIL_IN_USE") {
        this.form.controls.email.setErrors({ msg: error.message });
        this.form.controls.email.markAsTouched();
        document.getElementById("email")?.focus();
      } else {
        this.toast.error("Couldn't save the employee", { description: error instanceof Error ? error.message : "Please try again." });
      }
    }
  }
}
