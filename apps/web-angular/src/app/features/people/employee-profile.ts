import { Component, computed, inject, input, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import {
  LucideBadgeCheck,
  LucideCalendarDays,
  LucideDynamicIcon,
  LucideFileText,
  LucideImage,
  LucideLock,
  LucideMail,
  LucidePencil,
  LucidePhone,
  LucideUpload,
  LucideUserMinus,
  LucideUserX,
} from "@lucide/angular";
import { deptName, OrgData } from "@/data/org";
import { PeopleData } from "@/data/people";
import { categoryLabel, daysBetween, employmentTypeLabel, formatDate, fullName, yearsOfService } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import type { AttendanceToday, Certification, Contract } from "@/lib/types";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { EmployeeAvatar } from "@/ui/avatar";
import { DemoTag, EmploymentStatusBadge, StatusBadge, type Tone } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { DetailItem, DetailList, Timeline, type TimelineItem } from "@/ui/detail-list";
import { EmptyState, ForbiddenState, PageHeader, Panel } from "@/ui/layout-blocks";
import { TabPanel, Tabs, type TabDef } from "@/ui/tabs";
import { DeactivateDialog } from "./deactivate-dialog";

const ATTENDANCE: Record<AttendanceToday, { tone: Tone; label: string }> = {
  present: { tone: "success", label: "Present" },
  absent: { tone: "error", label: "Absent" },
  leave: { tone: "info", label: "On approved leave" },
  not_scheduled: { tone: "neutral", label: "Not scheduled" },
};
export const CONTRACT_TYPE: Record<Contract["type"], string> = { permanent: "Permanent", fixed_term: "Fixed-term", probation: "Probation" };

/** Employee detail: summary header → tabs (EMP-01/03/04/05, ACAD-01–04, CON summary). */
@Component({
  selector: "hr-employee-profile",
  imports: [
    PageHeader,
    Panel,
    EmptyState,
    ForbiddenState,
    EmployeeAvatar,
    EmploymentStatusBadge,
    StatusBadge,
    DemoTag,
    Btn,
    RouterLink,
    DetailList,
    DetailItem,
    Timeline,
    Tabs,
    TabPanel,
    DeactivateDialog,
    LucideDynamicIcon,
  ],
  templateUrl: "./employee-profile.html",
})
export class EmployeeProfile {
  /** Route parameter (component input binding). */
  readonly id = input.required<string>();
  private readonly people = inject(PeopleData);
  private readonly org = inject(OrgData);
  private readonly session = inject(DemoSession);

  protected readonly icons = {
    UserX: LucideUserX,
    Pencil: LucidePencil,
    Minus: LucideUserMinus,
    Mail: LucideMail,
    Phone: LucidePhone,
    Check: LucideBadgeCheck,
    Lock: LucideLock,
    Upload: LucideUpload,
    File: LucideFileText,
    Image: LucideImage,
    Calendar: LucideCalendarDays,
  };
  protected readonly fullName = fullName;
  protected readonly deptName = deptName;
  protected readonly formatDate = formatDate;
  protected readonly categoryLabel = categoryLabel;
  protected readonly employmentTypeLabel = employmentTypeLabel;
  protected readonly contractType = CONTRACT_TYPE;
  protected readonly attendance = ATTENDANCE;

  protected readonly tab = signal("overview");
  protected readonly deactivating = signal(false);
  protected readonly isHr = this.session.isHr;

  private readonly result = computed(() => this.people.find(this.id()));
  protected readonly employee = computed(() => this.result().employee);
  protected readonly exists = computed(() => this.result().exists);
  protected readonly crumbs = computed(() => [{ label: "People" }, { label: this.session.role() === "manager" ? "Team" : "Employees", href: "/people/employees" }]);

  protected readonly tabs = computed<TabDef[]>(() => [
    { value: "overview", label: "Overview" },
    { value: "employment", label: "Employment" },
    ...(this.employee()?.academic ? [{ value: "academic", label: "Academic profile" }] : []),
    { value: "documents", label: "Documents" },
  ]);

  protected readonly lastChange = computed(() => {
    const h = this.employee()?.statusHistory ?? [];
    return h[h.length - 1];
  });
  protected readonly service = computed(() => (this.employee() ? yearsOfService(this.employee()!.hireDate, DEMO_TODAY) : ""));
  protected readonly managerName = computed(() => {
    const e = this.employee();
    if (!e) return "";
    const managerId = this.org.departments().find((d) => d.id === e.departmentId)?.managerId;
    const m = this.people.lookup(managerId);
    return m && m.id !== e.id ? fullName(m) : "";
  });
  protected readonly activeContract = computed(() => this.employee()?.contracts.find((c) => c.status === "active"));
  protected readonly highestQualification = computed(() => this.employee()?.academic?.qualifications.find((q) => q.highest)?.degree ?? "");
  protected readonly subjectList = computed(() => this.employee()?.academic?.subjects.map((s) => s.name).join(", ") ?? "");

  protected readonly contracts = computed(() =>
    [...(this.employee()?.contracts ?? [])]
      .sort((a, b) => b.startDate.localeCompare(a.startDate))
      .map((c) => ({ ...c, days: c.endDate ? daysBetween(DEMO_TODAY, c.endDate) : null })),
  );
  protected readonly assignmentItems = computed<TimelineItem[]>(() => {
    const e = this.employee();
    if (!e) return [];
    return e.assignments.map((a, i) => ({
      key: `${a.effectiveDate}-${i}`,
      date: a.effectiveDate,
      title: a.position,
      detail: `${deptName(a.departmentId)} · ${a.note}`,
      current: i === 0 && e.status === "active",
    }));
  });
  protected readonly statusItems = computed<TimelineItem[]>(() =>
    [...(this.employee()?.statusHistory ?? [])].reverse().map((s, i) => ({
      key: `${s.effectiveDate}-${i}`,
      date: s.effectiveDate,
      title: s.status === "active" ? "Active" : "Inactive",
      detail: `${s.reason} · recorded by ${s.recordedBy}`,
      current: i === 0,
    })),
  );
  protected readonly qualifications = computed(() => [...(this.employee()?.academic?.qualifications ?? [])].sort((x, y) => y.year - x.year));

  protected certStatus(c: Certification): { tone: Tone; label: string } {
    if (!c.expiryDate) return { tone: "neutral", label: "No expiry" };
    const days = daysBetween(DEMO_TODAY, c.expiryDate);
    if (days < 0) return { tone: "error", label: "Expired" };
    if (days <= 90) return { tone: "pending", label: `Expires in ${days} days` };
    return { tone: "success", label: "Valid" };
  }
  protected dash(v: string | null | undefined) {
    return v ? v : "—";
  }
}
