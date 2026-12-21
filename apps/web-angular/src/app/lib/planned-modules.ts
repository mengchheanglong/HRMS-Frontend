/**
 * Screens in the inventory that are not built in stage one. Each route still
 * resolves so navigation never dead-ends; the page states plainly that the
 * screen is planned and which SRS requirements it will cover.
 */
export interface PlannedModule {
  title: string;
  description: string;
  srs: string[];
  stage: 2 | 3;
}

export const plannedModules: Record<string, PlannedModule> = {
  "/benefits": { title: "Benefits", description: "Benefit types, eligibility, enrollment history and insurance references.", srs: ["BEN-01", "BEN-02", "BEN-03", "BEN-04"], stage: 2 },
  "/announcements": { title: "Announcements", description: "Publish announcements to selected staff.", srs: ["NOT-04"], stage: 3 },
  "/reports": { title: "Reports", description: "Headcount, attendance, leave, turnover, recruitment, training and benefits reports with CSV export.", srs: ["REP-01", "REP-02", "REP-04", "REP-05"], stage: 2 },
  "/admin/settings": { title: "Settings", description: "Organization details, calendars, work schedules and business settings for authorized roles.", srs: ["ADM-01", "ADM-04"], stage: 2 },
  "/notifications": { title: "Notifications", description: "Your notifications with read and unread states and links to approved actions.", srs: ["NOT-01", "NOT-02", "NOT-03"], stage: 3 },
  "/me/profile": { title: "My profile", description: "Your profile, contract summary and work schedule. You can update permitted contact details.", srs: ["SELF-01", "SELF-02"], stage: 3 },
  "/me/attendance": { title: "My attendance", description: "Check in and out and view your attendance history.", srs: ["ATT-02", "SELF-03"], stage: 3 },
  "/me/leave": { title: "My leave", description: "Leave balances, requests and history.", srs: ["LV-02", "LV-07", "SELF-03"], stage: 3 },
  "/me/overtime": { title: "My overtime", description: "Submit and track overtime requests.", srs: ["ATT-06", "SELF-03"], stage: 3 },
  "/me/payslips": { title: "My payslips", description: "Your finalized payslips only.", srs: ["PAY-08", "SELF-04"], stage: 3 },
  "/me/benefits": { title: "My benefits", description: "Your permitted benefit records.", srs: ["BEN-03"], stage: 3 },
  "/me/training": { title: "My training", description: "Apply for training and view your history and certificates.", srs: ["TRN-02", "TRN-03"], stage: 3 },
  "/me/performance": { title: "My performance", description: "Self-evaluations and your finalized reviews.", srs: ["PERF-03", "PERF-04", "SELF-04"], stage: 3 },
  "/me/checklists": { title: "My checklists", description: "Onboarding or offboarding tasks assigned to you.", srs: ["LIFE-03", "SELF-04"], stage: 3 },
  "/me/documents": { title: "Document requests", description: "Request HR documents and download fulfilled ones.", srs: ["SELF-05"], stage: 3 },
  "/payroll": { title: "Payroll runs", description: "Monthly pay periods, draft validation, finalization and payslips.", srs: ["PAY-02", "PAY-03", "PAY-04", "PAY-05", "PAY-06", "PAY-07", "PAY-08"], stage: 3 },
  "/payroll/configuration": { title: "Pay configuration", description: "Effective-dated base salary, currency, allowances, deductions and overtime rates.", srs: ["PAY-01", "CON-02"], stage: 3 },
  "/payroll/payments": { title: "Payments", description: "External payment status and dates. Status never changes finalized amounts.", srs: ["PAY-09"], stage: 3 },
  "/reports/payroll": { title: "Payroll reports", description: "Gross, deductions and net totals grouped by currency and payment status.", srs: ["REP-03", "REP-04"], stage: 3 },
  "/admin/accounts": { title: "Accounts", description: "Create, deactivate and reset accounts.", srs: ["AUTH-02", "AUTH-05"], stage: 3 },
  "/admin/roles": { title: "Roles", description: "Assign roles from the predefined permission matrix.", srs: ["AUTH-03"], stage: 3 },
  "/admin/audit": { title: "Audit log", description: "Search and read immutable audit history.", srs: ["ADM-02", "ADM-03"], stage: 3 },
};
