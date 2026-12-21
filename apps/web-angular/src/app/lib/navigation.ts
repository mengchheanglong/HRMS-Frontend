import {
  LucideAward,
  LucideChartColumn,
  LucideBanknote,
  LucideBriefcaseBusiness,
  LucideBuilding,
  LucideCalendarCheck2,
  LucideCalendarClock,
  LucideCalendarDays,
  LucideSquareCheckBig,
  LucideClipboardCheck,
  LucideClock3,
  LucideFilePenLine,
  LucideFileText,
  LucideGift,
  LucideGraduationCap,
  LucideHeartHandshake,
  LucideKeyRound,
  LucideLayoutDashboard,
  LucideListChecks,
  LucideMegaphone,
  LucideReceipt,
  LucideScrollText,
  LucideSettings,
  LucideShuffle,
  LucideTimer,
  LucideTrendingUp,
  LucideCircleUser,
  LucideUserCog,
  LucideUserPlus,
  LucideUsers,
  LucideWallet,
  type LucideIcon,
} from "@lucide/angular";
import type { RoleId } from "./types";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

export interface RoleMeta {
  id: RoleId;
  label: string;
  workspace: string;
}

export const roles: RoleMeta[] = [
  { id: "hr_admin", label: "HR administrator", workspace: "HR workspace" },
  { id: "manager", label: "Department manager", workspace: "Manager workspace" },
  { id: "employee", label: "Employee", workspace: "My workspace" },
  { id: "payroll", label: "Payroll officer", workspace: "Payroll workspace" },
  { id: "system_admin", label: "System administrator", workspace: "Administration" },
  { id: "management", label: "Management", workspace: "Management" },
];

export const roleMeta = (id: RoleId) => roles.find((r) => r.id === id)!;

const overview = (label = "Overview"): NavItem => ({ label, href: "/dashboard", icon: LucideLayoutDashboard });

/** Role-scoped navigation (03-design/02-screen-inventory.md → Navigation groups). */
export const navigation: Record<RoleId, NavGroup[]> = {
  hr_admin: [
    { items: [overview()] },
    {
      label: "People",
      items: [
        { label: "Employees", href: "/people/employees", icon: LucideUsers },
        { label: "Organization", href: "/people/organization", icon: LucideBuilding },
        { label: "Contracts", href: "/people/contracts", icon: LucideFilePenLine },
        { label: "Promotions & transfers", href: "/people/movements", icon: LucideShuffle },
        { label: "Document requests", href: "/people/document-requests", icon: LucideFileText },
      ],
    },
    {
      label: "Time",
      items: [
        { label: "Attendance", href: "/time/attendance", icon: LucideCalendarCheck2 },
        { label: "Leave", href: "/time/leave", icon: LucideCalendarDays },
        { label: "Overtime", href: "/time/overtime", icon: LucideTimer },
        { label: "Schedules", href: "/time/schedules", icon: LucideCalendarClock },
      ],
    },
    {
      label: "Talent",
      items: [
        { label: "Recruitment", href: "/talent/recruitment", icon: LucideUserPlus },
        { label: "Onboarding & exits", href: "/talent/lifecycle", icon: LucideListChecks },
        { label: "Performance", href: "/talent/performance", icon: LucideTrendingUp },
        { label: "Training", href: "/talent/training", icon: LucideGraduationCap },
      ],
    },
    {
      label: "Workplace",
      items: [
        { label: "Benefits", href: "/benefits", icon: LucideHeartHandshake },
        { label: "Announcements", href: "/announcements", icon: LucideMegaphone },
        { label: "Reports", href: "/reports", icon: LucideChartColumn },
        { label: "HR settings", href: "/admin/settings", icon: LucideSettings },
      ],
    },
  ],
  manager: [
    { items: [overview()] },
    {
      label: "Department",
      items: [
        { label: "Team", href: "/people/employees", icon: LucideUsers },
        { label: "Approvals", href: "/approvals", icon: LucideClipboardCheck },
        { label: "Attendance", href: "/time/attendance", icon: LucideCalendarCheck2 },
        { label: "Leave calendar", href: "/time/leave", icon: LucideCalendarDays },
        { label: "Performance", href: "/talent/performance", icon: LucideTrendingUp },
        { label: "Reports", href: "/reports", icon: LucideChartColumn },
      ],
    },
  ],
  employee: [
    { items: [overview("My workspace")] },
    {
      label: "My records",
      items: [
        { label: "Profile", href: "/me/profile", icon: LucideCircleUser },
        { label: "Attendance", href: "/me/attendance", icon: LucideClock3 },
        { label: "Leave", href: "/me/leave", icon: LucideCalendarDays },
        { label: "Overtime", href: "/me/overtime", icon: LucideTimer },
        { label: "Payslips", href: "/me/payslips", icon: LucideReceipt },
        { label: "Benefits", href: "/me/benefits", icon: LucideGift },
      ],
    },
    {
      label: "Growth & tasks",
      items: [
        { label: "Training", href: "/me/training", icon: LucideGraduationCap },
        { label: "Performance", href: "/me/performance", icon: LucideAward },
        { label: "Checklists", href: "/me/checklists", icon: LucideSquareCheckBig },
        { label: "Document requests", href: "/me/documents", icon: LucideFileText },
      ],
    },
  ],
  payroll: [
    { items: [overview()] },
    {
      label: "Payroll",
      items: [
        { label: "Pay configuration", href: "/payroll/configuration", icon: LucideWallet },
        { label: "Payroll runs", href: "/payroll", icon: LucideBriefcaseBusiness },
        { label: "Payments", href: "/payroll/payments", icon: LucideBanknote },
        { label: "Payroll reports", href: "/reports/payroll", icon: LucideChartColumn },
      ],
    },
  ],
  system_admin: [
    { items: [overview()] },
    {
      label: "Administration",
      items: [
        { label: "Accounts", href: "/admin/accounts", icon: LucideUserCog },
        { label: "Roles", href: "/admin/roles", icon: LucideKeyRound },
        { label: "Settings", href: "/admin/settings", icon: LucideSettings },
        { label: "Audit log", href: "/admin/audit", icon: LucideScrollText },
      ],
    },
  ],
  management: [
    { items: [overview()] },
    { label: "Insights", items: [{ label: "Reports", href: "/reports", icon: LucideChartColumn }] },
  ],
};

/** Whether a role's navigation contains the given path (or a parent of it). */
export function roleCanSee(role: RoleId, pathname: string) {
  // Every staff member has notifications and a self-service workspace.
  if (pathname === "/notifications" || pathname === "/me" || pathname.startsWith("/me/")) return true;
  return navigation[role].some((g) =>
    g.items.some((i) => (i.href === "/dashboard" ? pathname === i.href : pathname === i.href || pathname.startsWith(`${i.href}/`))),
  );
}
