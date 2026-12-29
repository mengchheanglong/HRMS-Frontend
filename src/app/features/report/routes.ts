import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Extra report routes stay on placeholder until after the required checkpoint. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const REPORT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Reports',
    canActivate: [
      permissionGuard(
        Permissions.REPORT_HR,
        Permissions.REPORT_AGGREGATE,
        Permissions.REPORT_PAYROLL,
      ),
    ],
    loadComponent: () => import('./pages/report-home.page').then((m) => m.ReportHomePage),
  },
  {
    path: 'headcount',
    title: 'Headcount report',
    canActivate: [permissionGuard(Permissions.REPORT_HR, Permissions.REPORT_AGGREGATE)],
    loadComponent: () =>
      import('./pages/headcount-report.page').then((m) => m.HeadcountReportPage),
  },
  {
    path: 'attendance',
    title: 'Attendance report',
    canActivate: [permissionGuard(Permissions.REPORT_HR, Permissions.REPORT_AGGREGATE)],
    loadComponent: () =>
      import('./pages/attendance-report.page').then((m) => m.AttendanceReportPage),
  },
  {
    path: 'leave',
    title: 'Leave report',
    canActivate: [permissionGuard(Permissions.REPORT_HR, Permissions.REPORT_AGGREGATE)],
    loadComponent: () => import('./pages/leave-report.page').then((m) => m.LeaveReportPage),
  },
  {
    path: 'payroll',
    title: 'Payroll report',
    canActivate: [permissionGuard(Permissions.REPORT_PAYROLL)],
    loadComponent: placeholder,
    data: { placeholder: 'PayrollReportPage', feature: 'report' },
  },
  {
    path: 'turnover',
    title: 'Turnover report',
    canActivate: [permissionGuard(Permissions.REPORT_HR)],
    loadComponent: placeholder,
    data: { placeholder: 'TurnoverReportPage', feature: 'report' },
  },
  {
    path: 'recruitment',
    title: 'Recruitment report',
    canActivate: [permissionGuard(Permissions.REPORT_HR)],
    loadComponent: placeholder,
    data: { placeholder: 'RecruitmentReportPage', feature: 'report' },
  },
  {
    path: 'training',
    title: 'Training report',
    canActivate: [permissionGuard(Permissions.REPORT_HR)],
    loadComponent: placeholder,
    data: { placeholder: 'TrainingReportPage', feature: 'report' },
  },
  {
    path: 'benefits',
    title: 'Benefit report',
    canActivate: [permissionGuard(Permissions.REPORT_HR, Permissions.BENEFIT_READ)],
    loadComponent: placeholder,
    data: { placeholder: 'BenefitReportPage', feature: 'report' },
  },
  {
    path: 'performance',
    title: 'Performance report',
    canActivate: [permissionGuard(Permissions.REPORT_HR)],
    loadComponent: placeholder,
    data: { placeholder: 'PerformanceReportPage', feature: 'report' },
  },
];
