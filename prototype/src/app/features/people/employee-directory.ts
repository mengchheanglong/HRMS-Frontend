import { Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { LucideChevronRight, LucideDynamicIcon, LucidePlus, LucideSearch, LucideSearchX, LucideX } from "@lucide/angular";
import { deptName, OrgData } from "@/data/org";
import { PeopleData } from "@/data/people";
import { categoryLabel, employmentTypeLabel, fullName } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import { personas } from "@/mocks/fixtures";
import { EmployeeAvatar } from "@/ui/avatar";
import { DemoTag, EmploymentStatusBadge } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { HrSelect, type Option } from "@/ui/form-controls";
import { EmptyState, ForbiddenState, PageHeader } from "@/ui/layout-blocks";
import { Pagination } from "@/ui/pagination";

const PAGE_SIZE = 10;
type FilterKey = "q" | "department" | "position" | "status" | "category";
const DEFAULTS: Record<FilterKey, string> = { q: "", department: "all", position: "all", status: "active", category: "all" };

/** Employee directory (EMP-02): search and filter by name, department, position and status. */
@Component({
  selector: "hr-employee-directory",
  imports: [PageHeader, DemoTag, Btn, RouterLink, HrSelect, EmptyState, ForbiddenState, Pagination, EmployeeAvatar, EmploymentStatusBadge, LucideDynamicIcon],
  templateUrl: "./employee-directory.html",
})
export class EmployeeDirectory {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly session = inject(DemoSession);
  private readonly people = inject(PeopleData);
  private readonly org = inject(OrgData);

  protected readonly icons = { Plus: LucidePlus, Search: LucideSearch, SearchX: LucideSearchX, X: LucideX, Chevron: LucideChevronRight };
  protected readonly fullName = fullName;
  protected readonly deptName = deptName;
  protected readonly categoryLabel = categoryLabel;
  protected readonly employmentTypeLabel = employmentTypeLabel;
  protected readonly pageSize = PAGE_SIZE;

  protected readonly role = this.session.role;
  protected readonly allowed = computed(() => this.role() === "hr_admin" || this.role() === "manager");
  protected readonly isManager = computed(() => this.role() === "manager");
  protected readonly managerDept = deptName(personas.manager.departmentId);

  // Filters live in the URL so they survive navigating to a profile and back.
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly filters = computed(
    () => Object.fromEntries((Object.keys(DEFAULTS) as FilterKey[]).map((k) => [k, this.params().get(k) ?? DEFAULTS[k]])) as Record<FilterKey, string>,
  );
  private readonly pageParam = computed(() => Math.max(1, Number(this.params().get("page")) || 1));

  protected readonly departmentOptions = computed<Option[]>(() =>
    this.isManager()
      ? [{ value: "all", label: this.managerDept }]
      : [{ value: "all", label: "All departments" }, ...this.org.departments().map((d) => ({ value: d.id, label: d.name }))],
  );
  protected readonly positionOptions = computed<Option[]>(() => {
    const dept = this.filters().department;
    const pool = this.people.visible().filter((e) => dept === "all" || e.departmentId === dept);
    return [{ value: "all", label: "All positions" }, ...[...new Set(pool.map((e) => e.position))].sort().map((p) => ({ value: p, label: p }))];
  });
  protected readonly categoryOptions: Option[] = [
    { value: "all", label: "All categories" },
    { value: "academic", label: "Academic" },
    { value: "non_academic", label: "Non-academic" },
  ];
  protected readonly statusOptions: Option[] = [
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
    { value: "all", label: "All statuses" },
  ];

  protected readonly filtered = computed(() => {
    const f = this.filters();
    const q = f.q.trim().toLowerCase();
    return this.people
      .visible()
      .filter((e) => {
        if (f.department !== "all" && e.departmentId !== f.department) return false;
        if (f.position !== "all" && e.position !== f.position) return false;
        if (f.status !== "all" && e.status !== f.status) return false;
        if (f.category !== "all" && e.category !== f.category) return false;
        if (!q) return true;
        return [fullName(e), e.nameKh ?? "", e.id, e.email].some((field) => field.toLowerCase().includes(q));
      })
      .sort((a, b) => fullName(a).localeCompare(fullName(b)));
  });
  protected readonly page = computed(() => Math.min(this.pageParam(), Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE))));
  protected readonly rows = computed(() => this.filtered().slice((this.page() - 1) * PAGE_SIZE, this.page() * PAGE_SIZE));
  protected readonly hasFilters = computed(() => (Object.keys(DEFAULTS) as FilterKey[]).some((k) => this.filters()[k] !== DEFAULTS[k]));

  protected update(next: Partial<Record<FilterKey | "page", string>>) {
    const queryParams: Record<string, string | null> = {};
    for (const [k, v] of Object.entries(next)) {
      const fallback = k === "page" ? "1" : DEFAULTS[k as FilterKey];
      queryParams[k] = v === undefined || v === fallback ? null : v;
    }
    if (!("page" in next)) queryParams["page"] = null;
    this.router.navigate([], { relativeTo: this.route, queryParams, queryParamsHandling: "merge", replaceUrl: true });
  }

  protected reset() {
    this.router.navigate([], { relativeTo: this.route, replaceUrl: true });
  }
}
