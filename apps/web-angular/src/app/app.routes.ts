import type { Routes } from "@angular/router";
import { AppShell } from "./shell/app-shell";

export const routes: Routes = [
  { path: "", pathMatch: "full", redirectTo: "dashboard" },
  {
    path: "",
    component: AppShell,
    children: [
      { path: "dashboard", title: "Overview", loadComponent: () => import("./features/dashboard/dashboard-page").then((m) => m.DashboardPage) },
      {
        path: "people/employees",
        children: [
          { path: "", title: "Employees", loadComponent: () => import("./features/people/employee-directory").then((m) => m.EmployeeDirectory) },
          { path: "new", title: "Add employee", data: { mode: "create" }, loadComponent: () => import("./features/people/employee-form").then((m) => m.EmployeeForm) },
          { path: ":id", title: "Employee profile", loadComponent: () => import("./features/people/employee-profile").then((m) => m.EmployeeProfile) },
          { path: ":id/edit", title: "Edit employee", data: { mode: "edit" }, loadComponent: () => import("./features/people/employee-form").then((m) => m.EmployeeForm) },
        ],
      },
      { path: "people/organization", title: "Organization", loadComponent: () => import("./features/org/organization-page").then((m) => m.OrganizationPage) },
      { path: "people/contracts", title: "Contracts", loadComponent: () => import("./features/people/contracts-page").then((m) => m.ContractsPage) },
      { path: "people/movements", title: "Promotions & transfers", loadComponent: () => import("./features/people/movements-page").then((m) => m.MovementsPage) },
      { path: "people/document-requests", title: "Document requests", loadComponent: () => import("./features/people/document-requests-page").then((m) => m.DocumentRequestsPage) },
      // TALENT_ROUTES
      { path: "talent/training", title: "Training", loadComponent: () => import("./features/talent/training-page").then((m) => m.TrainingPage) },
      { path: "talent/performance", title: "Performance", loadComponent: () => import("./features/talent/performance-page").then((m) => m.PerformancePage) },
      { path: "talent/lifecycle", title: "Onboarding & exits", loadComponent: () => import("./features/talent/lifecycle-page").then((m) => m.LifecyclePage) },
      { path: "talent/recruitment", title: "Recruitment", loadComponent: () => import("./features/talent/recruitment-page").then((m) => m.RecruitmentPage) },
      // TIME_ROUTES
      { path: "time/overtime", title: "Overtime", loadComponent: () => import("./features/time/overtime-page").then((m) => m.OvertimePage) },
      { path: "approvals", title: "Approvals", loadComponent: () => import("./features/approvals/approvals-page").then((m) => m.ApprovalsPage) },
      { path: "time/attendance", title: "Attendance", loadComponent: () => import("./features/time/attendance-page").then((m) => m.AttendancePage) },
      { path: "time/schedules", title: "Schedules", loadComponent: () => import("./features/time/schedules-page").then((m) => m.SchedulesPage) },
      { path: "time/leave", title: "Leave", loadComponent: () => import("./features/time/leave-page").then((m) => m.LeavePage) },
      { path: "**", loadComponent: () => import("./shell/planned-screen").then((m) => m.PlannedScreen) },
    ],
  },
];
