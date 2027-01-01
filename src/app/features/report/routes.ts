import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

export const REPORT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Reports',
    canActivate: [permissionGuard(Permissions.REPORT_HR, Permissions.REPORT_AGGREGATE)],
    loadComponent: () => import('./pages/report-home.page').then((m) => m.ReportHomePage),
  },
  {
    path: 'headcount',
    title: 'Headcount report',
    canActivate: [permissionGuard(Permissions.REPORT_HR, Permissions.REPORT_AGGREGATE)],
    loadComponent: () => import('./pages/headcount-report.page').then((m) => m.HeadcountReportPage),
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
];
