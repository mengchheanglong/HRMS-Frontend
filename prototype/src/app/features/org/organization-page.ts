import { Component, computed, inject, type OnInit, input, output, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { LucideArchive, LucideDynamicIcon, LucidePencil, LucidePlus, LucideRotateCcw, LucideUsers } from "@lucide/angular";
import { OrgData } from "@/data/org";
import { PeopleData } from "@/data/people";
import { categoryLabel, fullName } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import type { Department, StaffCategory } from "@/lib/types";
import { departmentStore, positionStore, type Position } from "@/mocks/org";
import { updateById } from "@/mocks/store";
import { Guarded } from "@/shell/guard";
import { EmployeeAvatar } from "@/ui/avatar";
import { DemoTag, RequestStatus } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { FormDialog } from "@/ui/dialog";
import { HrInput, HrNativeSelect, HrSelect, HrTextarea } from "@/ui/form-controls";
import { FormField } from "@/ui/form-field";
import { EmptyState, PageHeader } from "@/ui/layout-blocks";
import { TabPanel, Tabs } from "@/ui/tabs";
import { ToastService } from "@/ui/toast";
import { Toolbar } from "@/ui/toolbar";

/** Create or edit a department; name must be unique. */
@Component({
  selector: "hr-department-dialog",
  imports: [FormDialog, FormField, HrInput, HrNativeSelect, FormsModule],
  template: `
    <hr-form-dialog [title]="dept() ? 'Edit ' + dept()!.name : 'New department'" [submitLabel]="dept() ? 'Save changes' : 'Create department'" (submitted)="submit()" (closed)="closed.emit()">
      <hr-field class="sm:col-span-2" fieldId="dept-name" label="Name" [required]="true" [error]="errors()['name']">
        <input hrInput id="dept-name" [(ngModel)]="name" [attr.aria-invalid]="errors()['name'] ? true : null" />
      </hr-field>
      <hr-field fieldId="dept-short" label="Short name" [required]="true" [error]="errors()['shortName']">
        <input hrInput id="dept-short" [(ngModel)]="shortName" [attr.aria-invalid]="errors()['shortName'] ? true : null" />
      </hr-field>
      <hr-field fieldId="dept-manager" label="Department manager" [hint]="dept() ? 'Staff in this department' : 'Assign after staff join the department'">
        <select hrInput id="dept-manager" [(ngModel)]="managerId" [disabled]="!dept()">
          <option value="">Not assigned</option>
          @for (e of candidates(); track e.id) {
            <option [value]="e.id">{{ e.label }}</option>
          }
        </select>
      </hr-field>
    </hr-form-dialog>
  `,
})
export class DepartmentDialog implements OnInit {
  readonly dept = input<Department | undefined>(undefined);
  readonly closed = output<void>();
  private readonly people = inject(PeopleData);
  private readonly org = inject(OrgData);
  private readonly toast = inject(ToastService);
  protected readonly name = signal("");
  protected readonly shortName = signal("");
  protected readonly managerId = signal("");
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly candidates = computed(() =>
    this.people
      .active()
      .filter((e) => e.departmentId === this.dept()?.id)
      .sort((a, b) => fullName(a).localeCompare(fullName(b)))
      .map((e) => ({ id: e.id, label: `${fullName(e)} · ${e.position}` })),
  );

  ngOnInit() {
    const d = this.dept();
    this.name.set(d?.name ?? "");
    this.shortName.set(d?.shortName ?? "");
    this.managerId.set(d?.managerId ?? "");
  }

  protected submit() {
    const d = this.dept();
    const name = this.name().trim();
    const next: Record<string, string> = {};
    if (name.length < 3) next["name"] = "Enter a department name";
    else if (this.org.departments().some((x) => x.id !== d?.id && x.name.toLowerCase() === name.toLowerCase())) next["name"] = "A department with this name already exists";
    if (this.shortName().trim().length < 2) next["shortName"] = "Enter a short name";
    this.errors.set(next);
    if (Object.keys(next).length) return;
    if (d) {
      updateById(departmentStore, d.id, { name, shortName: this.shortName().trim(), managerId: this.managerId() || undefined });
      this.toast.success("Department updated");
    } else {
      departmentStore.set((list) => [...list, { id: `d${list.length + 1}`, name, shortName: this.shortName().trim() }]);
      this.toast.success(`${name} created`);
    }
    this.closed.emit();
  }
}

/** Create or edit a position; occupied positions keep their title and department (ORG-02). */
@Component({
  selector: "hr-position-dialog",
  imports: [FormDialog, FormField, HrInput, HrTextarea, HrNativeSelect, FormsModule],
  template: `
    <hr-form-dialog [title]="pos() ? 'Edit ' + pos()!.title : 'New position'" [submitLabel]="pos() ? 'Save changes' : 'Create position'" (submitted)="submit()" (closed)="closed.emit()">
      <hr-field class="sm:col-span-2" fieldId="pos-title" label="Title" [required]="true" [error]="errors()['title']" [hint]="occupied() ? 'Title and department are locked while staff hold this position.' : null">
        <input hrInput id="pos-title" [(ngModel)]="title" [disabled]="occupied()" [attr.aria-invalid]="errors()['title'] ? true : null" />
      </hr-field>
      <hr-field fieldId="pos-dept" label="Department" [required]="true" [error]="errors()['departmentId']">
        <select hrInput id="pos-dept" [(ngModel)]="departmentId" [disabled]="occupied()" [attr.aria-invalid]="errors()['departmentId'] ? true : null">
          <option value="">Select department</option>
          @for (d of departments(); track d.id) {
            <option [value]="d.id">{{ d.name }}</option>
          }
        </select>
      </hr-field>
      <hr-field fieldId="pos-cat" label="Staff category" [required]="true">
        <select hrInput id="pos-cat" [(ngModel)]="category">
          <option value="academic">Academic</option>
          <option value="non_academic">Non-academic</option>
        </select>
      </hr-field>
      <hr-field class="sm:col-span-2" fieldId="pos-desc" label="Job description" [required]="true" [error]="errors()['description']">
        <textarea hrInput id="pos-desc" rows="3" [(ngModel)]="description" [attr.aria-invalid]="errors()['description'] ? true : null"></textarea>
      </hr-field>
    </hr-form-dialog>
  `,
})
export class PositionDialog implements OnInit {
  readonly pos = input<Position | undefined>(undefined);
  readonly closed = output<void>();
  private readonly people = inject(PeopleData);
  private readonly org = inject(OrgData);
  private readonly toast = inject(ToastService);
  protected readonly departments = computed(() => this.org.departments().filter((d) => !d.archived));
  protected readonly title = signal("");
  protected readonly departmentId = signal("");
  protected readonly category = signal<StaffCategory>("academic");
  protected readonly description = signal("");
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly occupied = computed(() => {
    const p = this.pos();
    return p ? this.people.active().some((e) => e.departmentId === p.departmentId && e.position === p.title) : false;
  });

  ngOnInit() {
    const p = this.pos();
    this.title.set(p?.title ?? "");
    this.departmentId.set(p?.departmentId ?? "");
    this.category.set(p?.category ?? "academic");
    this.description.set(p?.description ?? "");
  }

  protected submit() {
    const p = this.pos();
    const title = this.title().trim();
    const next: Record<string, string> = {};
    if (title.length < 3) next["title"] = "Enter a position title";
    if (!this.departmentId()) next["departmentId"] = "Choose a department";
    if (!next["title"] && this.departmentId() && this.org.positions().some((x) => x.id !== p?.id && x.departmentId === this.departmentId() && x.title.toLowerCase() === title.toLowerCase()))
      next["title"] = "This position already exists in the department";
    if (this.description().trim().length < 10) next["description"] = "Add a short job description (at least 10 characters)";
    this.errors.set(next);
    if (Object.keys(next).length) return;
    const patch = { title, departmentId: this.departmentId(), category: this.category(), description: this.description().trim() };
    if (p) {
      updateById(positionStore, p.id, patch);
      this.toast.success("Position updated");
    } else {
      positionStore.set((list) => [...list, { id: `pos-${list.length + 1}-${Date.now() % 1000}`, ...patch, status: "active" }]);
      this.toast.success(`${title} created`);
    }
    this.closed.emit();
  }
}

/** Departments, positions and reporting structure (ORG-01..04). */
@Component({
  selector: "hr-organization-page",
  imports: [
    Guarded,
    PageHeader,
    DemoTag,
    Btn,
    Tabs,
    TabPanel,
    EmployeeAvatar,
    RequestStatus,
    Toolbar,
    HrSelect,
    EmptyState,
    FormDialog,
    DepartmentDialog,
    PositionDialog,
    LucideDynamicIcon,
  ],
  templateUrl: "./organization-page.html",
})
export class OrganizationPage {
  private readonly org = inject(OrgData);
  private readonly people = inject(PeopleData);
  private readonly toast = inject(ToastService);
  protected readonly isHr = inject(DemoSession).isHr;
  protected readonly icons = { Plus: LucidePlus, Users: LucideUsers, Pencil: LucidePencil, Archive: LucideArchive, Restore: LucideRotateCcw };
  protected readonly fullName = fullName;
  protected readonly categoryLabel = categoryLabel;

  protected readonly tab = signal("structure");
  protected readonly deptDialog = signal<{ dept?: Department } | null>(null);
  protected readonly posDialog = signal<{ pos?: Position } | null>(null);
  protected readonly blocked = signal<{ title: string; count: number } | null>(null);
  protected readonly deptFilter = signal("all");
  protected readonly statusFilter = signal("active");

  protected readonly departments = this.org.departments;
  protected readonly positions = this.org.positions;
  protected readonly liveDepartments = computed(() => this.departments().filter((d) => !d.archived));
  protected readonly tabs = computed(() => [
    { value: "structure", label: "Structure" },
    { value: "departments", label: "Departments", count: this.liveDepartments().length },
    { value: "positions", label: "Positions", count: this.positions().filter((p) => p.status === "active").length },
  ]);
  protected readonly deptOptions = computed(() => [{ value: "all", label: "All departments" }, ...this.departments().map((d) => ({ value: d.id, label: d.name }))]);
  protected readonly statusOptions = [
    { value: "active", label: "Active" },
    { value: "archived", label: "Archived" },
    { value: "all", label: "All statuses" },
  ];

  protected staffIn(deptId: string) {
    return this.people.active().filter((e) => e.departmentId === deptId).length;
  }
  protected assigned(p: Position) {
    return this.people.active().filter((e) => e.departmentId === p.departmentId && e.position === p.title).length;
  }
  protected manager(d: Department) {
    return this.people.lookup(d.managerId);
  }
  protected deptLabel(id: string) {
    return this.departments().find((d) => d.id === id)?.name ?? id;
  }
  protected activePositions(deptId: string, excludeTitle?: string) {
    return this.positions().filter((p) => p.departmentId === deptId && p.status === "active" && p.title !== excludeTitle);
  }

  protected readonly visiblePositions = computed(() =>
    this.positions()
      .filter((p) => (this.deptFilter() === "all" || p.departmentId === this.deptFilter()) && (this.statusFilter() === "all" || p.status === this.statusFilter()))
      .sort((a, b) => a.departmentId.localeCompare(b.departmentId) || a.title.localeCompare(b.title)),
  );

  protected archiveDepartment(d: Department) {
    const count = this.staffIn(d.id);
    // ORG-04: occupied units can't be archived until staff are reassigned.
    if (count > 0) return this.blocked.set({ title: d.name, count });
    updateById(departmentStore, d.id, { archived: true });
    this.toast.success(`${d.name} archived`);
  }

  protected archivePosition(p: Position) {
    const count = this.assigned(p);
    if (count > 0) return this.blocked.set({ title: `${p.title} (${this.deptLabel(p.departmentId)})`, count });
    updateById(positionStore, p.id, { status: "archived" });
    this.toast.success(`${p.title} archived`);
  }

  protected restorePosition(p: Position) {
    updateById(positionStore, p.id, { status: "active" });
    this.toast.success(`${p.title} restored`);
  }
}
