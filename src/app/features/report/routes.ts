import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/report.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const REPORT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Reports',
    canActivate: [
      permissionGuard(
        Permissions.REPORT_WORKFORCE,
        Permissions.REPORT_OPERATIONS_ALL,
        Permissions.REPORT_OPERATIONS_DEPARTMENT,
        Permissions.REPORT_OPERATIONS_AGGREGATE,
        Permissions.REPORT_PAYROLL,
      ),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'ReportHomePage', feature: 'report' },
  },
  {
    path: 'headcount',
    title: 'Headcount report',
    canActivate: [permissionGuard(Permissions.REPORT_WORKFORCE)],
    loadComponent: placeholder,
    data: { placeholder: 'HeadcountReportPage', feature: 'report' },
  },
  {
    path: 'attendance',
    title: 'Attendance report',
    canActivate: [
      permissionGuard(
        Permissions.REPORT_OPERATIONS_ALL,
        Permissions.REPORT_OPERATIONS_DEPARTMENT,
        Permissions.REPORT_OPERATIONS_AGGREGATE,
      ),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'AttendanceReportPage', feature: 'report' },
  },
  {
    path: 'leave',
    title: 'Leave report',
    canActivate: [
      permissionGuard(
        Permissions.REPORT_OPERATIONS_ALL,
        Permissions.REPORT_OPERATIONS_DEPARTMENT,
        Permissions.REPORT_OPERATIONS_AGGREGATE,
      ),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'LeaveReportPage', feature: 'report' },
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
    canActivate: [permissionGuard(Permissions.REPORT_WORKFORCE)],
    loadComponent: placeholder,
    data: { placeholder: 'TurnoverReportPage', feature: 'report' },
  },
  {
    path: 'recruitment',
    title: 'Recruitment report',
    canActivate: [permissionGuard(Permissions.REPORT_WORKFORCE)],
    loadComponent: placeholder,
    data: { placeholder: 'RecruitmentReportPage', feature: 'report' },
  },
  {
    path: 'training',
    title: 'Training report',
    canActivate: [permissionGuard(Permissions.REPORT_WORKFORCE)],
    loadComponent: placeholder,
    data: { placeholder: 'TrainingReportPage', feature: 'report' },
  },
  {
    path: 'benefits',
    title: 'Benefit report',
    canActivate: [permissionGuard(Permissions.REPORT_WORKFORCE, Permissions.BENEFIT_READ)],
    loadComponent: placeholder,
    data: { placeholder: 'BenefitReportPage', feature: 'report' },
  },
  {
    path: 'performance',
    title: 'Performance report',
    canActivate: [permissionGuard(Permissions.REPORT_WORKFORCE)],
    loadComponent: placeholder,
    data: { placeholder: 'PerformanceReportPage', feature: 'report' },
  },
];
