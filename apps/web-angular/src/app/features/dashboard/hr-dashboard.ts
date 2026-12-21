import { Component, computed, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import {
  LucideCalendarDays,
  LucideClipboardList,
  LucideDynamicIcon,
  LucideFileText,
  LucideGraduationCap,
  LucidePlus,
  LucideTimer,
  LucideUserRoundCog,
  LucideUsers,
  type LucideIcon,
} from "@lucide/angular";
import { deptName, OrgData } from "@/data/org";
import { PeopleData } from "@/data/people";
import { HrQueue } from "@/features/approvals/rules";
import { daysBetween, formatDate, fullName } from "@/lib/format";
import type { RequestKind } from "@/lib/types";
import { announcements, DEMO_TODAY } from "@/mocks/fixtures";
import { applicantStore, jobStore } from "@/mocks/talent";
import { EmployeeAvatar } from "@/ui/avatar";
import { DemoTag, StatusBadge, type Tone } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { EmptyState, PageHeader, Panel, StatCard } from "@/ui/layout-blocks";

const SEGMENTS = [
  { key: "present", label: "Present", className: "bg-primary" },
  { key: "leave", label: "Approved leave", className: "bg-[#86b89a]" },
  { key: "absent", label: "Absent", className: "bg-[#dc2626]" },
] as const;

const REQUEST_META: Record<RequestKind, { label: string; icon: LucideIcon }> = {
  leave: { label: "Leave", icon: LucideCalendarDays },
  overtime: { label: "Overtime", icon: LucideTimer },
  document: { label: "Document", icon: LucideFileText },
};

/**
 * HR administrator overview. Deliberately shows no salary or payroll values
 * (payroll requires a separate explicit role).
 */
@Component({
  selector: "hr-hr-dashboard",
  imports: [PageHeader, Panel, StatCard, EmptyState, StatusBadge, DemoTag, EmployeeAvatar, Btn, RouterLink, LucideDynamicIcon],
  templateUrl: "./hr-dashboard.html",
})
export class HrDashboard {
  private readonly people = inject(PeopleData);
  private readonly org = inject(OrgData);
  private readonly queue = inject(HrQueue);

  protected readonly today = DEMO_TODAY;
  protected readonly todayLabel = formatDate(DEMO_TODAY, "long");
  protected readonly announcements = announcements;
  protected readonly segments = SEGMENTS;
  protected readonly meta = REQUEST_META;
  protected readonly icons = { Users: LucideUsers, Grad: LucideGraduationCap, Staff: LucideUserRoundCog, Queue: LucideClipboardList, Plus: LucidePlus };
  protected readonly fullName = fullName;
  protected readonly formatDate = formatDate;
  protected readonly deptName = deptName;

  protected readonly active = this.people.active;
  protected readonly departments = this.org.departments;
  protected readonly requests = this.queue.items;
  protected readonly academic = computed(() => this.active().filter((e) => e.category === "academic").length);
  protected readonly counts = computed(() => {
    const r = this.requests();
    return { leave: r.filter((x) => x.kind === "leave").length, overtime: r.filter((x) => x.kind === "overtime").length, document: r.filter((x) => x.kind === "document").length };
  });
  protected pct(n: number, d: number) {
    return d === 0 ? 0 : Math.round((n / d) * 100);
  }
  protected person(id: string) {
    return this.people.lookup(id);
  }

  protected readonly attendance = computed(() => {
    const list = this.active();
    const tally = (s: string) => list.filter((e) => e.attendanceToday === s).length;
    const notScheduled = tally("not_scheduled");
    const scheduled = list.length - notScheduled;
    const values: Record<string, number> = { present: tally("present"), leave: tally("leave"), absent: tally("absent") };
    return { notScheduled, scheduled, values, label: SEGMENTS.map((s) => `${s.label} ${values[s.key]}`).join(", ") };
  });

  protected readonly headcount = computed(() => {
    const rows = this.departments().map((d) => {
      const members = this.active().filter((e) => e.departmentId === d.id);
      const academic = members.filter((e) => e.category === "academic").length;
      return { ...d, total: members.length, academic, nonAcademic: members.length - academic };
    });
    const max = Math.max(...rows.map((r) => r.total), 1);
    return rows.map((r) => ({ ...r, width: (r.total / max) * 100, acadPct: (r.academic / Math.max(r.total, 1)) * 100, nonPct: (r.nonAcademic / Math.max(r.total, 1)) * 100 }));
  });

  protected readonly leadDays = computed(() => this.org.settings().contractReminderDays);
  protected readonly expiring = computed(() =>
    this.active()
      .map((e) => {
        const c = e.contracts.find((x) => x.status === "active");
        return c?.endDate ? { employee: e, endDate: c.endDate, days: daysBetween(DEMO_TODAY, c.endDate) } : null;
      })
      .filter((r): r is NonNullable<typeof r> => r !== null && r.days >= 0 && r.days <= this.leadDays())
      .sort((a, b) => a.days - b.days),
  );
  protected expiryTone(days: number): Tone {
    return days <= 14 ? "error" : days <= 30 ? "pending" : "neutral";
  }

  protected readonly vacancies = computed(() =>
    jobStore
      .state()
      .filter((j) => j.status === "published")
      .map((j) => {
        const mine = applicantStore.state().filter((a) => a.jobId === j.id);
        return { ...j, applicants: mine.length, inInterview: mine.filter((a) => a.stage === "interview").length };
      }),
  );
}
