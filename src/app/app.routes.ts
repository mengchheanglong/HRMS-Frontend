import { Routes } from '@angular/router';
import { authGuard, employeeGuard } from './core/guards/session.guards';
import { StatusPage } from './shared/components/status.page';

/** Every route prefix. Feature owners edit only their own features/<feature>/routes.ts. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  {
    path: 'careers',
    loadComponent: () => import('./layouts/public.layout').then((m) => m.PublicLayout),
    loadChildren: () => import('./features/recruitment/routes').then((m) => m.CAREERS_ROUTES),
  },
  {
    path: '',
    loadComponent: () => import('./layouts/workspace.layout').then((m) => m.WorkspaceLayout),
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      {
        path: 'admin/audit',
        loadChildren: () => import('./features/administration/routes').then((m) => m.AUDIT_ROUTES),
      },
      {
        path: 'admin/settings',
        loadChildren: () =>
          import('./features/administration/routes').then((m) => m.SETTINGS_ROUTES),
      },
      {
        path: 'attendance',
        loadChildren: () => import('./features/attendance/routes').then((m) => m.ATTENDANCE_ROUTES),
      },
      {
        path: 'holidays',
        loadChildren: () => import('./features/attendance/routes').then((m) => m.HOLIDAY_ROUTES),
      },
      {
        path: 'me/attendance',
        canActivate: [employeeGuard],
        loadChildren: () =>
          import('./features/attendance/routes').then((m) => m.ATTENDANCE_ME_ROUTES),
      },
      {
        path: 'me/overtime',
        canActivate: [employeeGuard],
        loadChildren: () =>
          import('./features/attendance/routes').then((m) => m.OVERTIME_ME_ROUTES),
      },
      {
        path: 'overtime',
        loadChildren: () => import('./features/attendance/routes').then((m) => m.OVERTIME_ROUTES),
      },
      {
        path: 'work-schedules',
        loadChildren: () => import('./features/attendance/routes').then((m) => m.SCHEDULE_ROUTES),
      },
      {
        path: 'admin/integration',
        loadChildren: () =>
          import('./features/integration/routes').then((m) => m.INTEGRATION_ROUTES),
      },
      {
        path: 'admin/users',
        loadChildren: () => import('./features/auth/routes').then((m) => m.USER_ADMIN_ROUTES),
      },
      {
        path: 'benefits',
        loadChildren: () => import('./features/benefit/routes').then((m) => m.BENEFIT_ROUTES),
      },
      {
        path: 'me/benefits',
        canActivate: [employeeGuard],
        loadChildren: () => import('./features/benefit/routes').then((m) => m.BENEFIT_ME_ROUTES),
      },
      {
        path: 'appointments',
        loadChildren: () =>
          import('./features/employment/routes').then((m) => m.APPOINTMENT_ROUTES),
      },
      {
        path: 'contracts',
        loadChildren: () => import('./features/contract/routes').then((m) => m.CONTRACT_ROUTES),
      },
      {
        path: 'documents',
        loadChildren: () => import('./features/document/routes').then((m) => m.DOCUMENT_ROUTES),
      },
      {
        path: 'me/documents',
        canActivate: [employeeGuard],
        loadChildren: () => import('./features/document/routes').then((m) => m.DOCUMENT_ME_ROUTES),
      },
      {
        path: 'employees/:id/documents',
        loadChildren: () =>
          import('./features/document/routes').then((m) => m.EMPLOYEE_DOCUMENT_ROUTES),
      },
      {
        path: 'employees/:id/status',
        loadChildren: () =>
          import('./features/employment/routes').then((m) => m.EMPLOYMENT_STATUS_ROUTES),
      },
      {
        path: 'employees',
        loadChildren: () => import('./features/employee/routes').then((m) => m.EMPLOYEE_ROUTES),
      },
      {
        path: 'lecturer-qualifications',
        loadChildren: () => import('./features/employee/routes').then((m) => m.LECTURER_ROUTES),
      },
      {
        path: 'subjects',
        loadChildren: () => import('./features/employee/routes').then((m) => m.SUBJECT_ROUTES),
      },
      {
        path: 'leave',
        loadChildren: () => import('./features/leave/routes').then((m) => m.LEAVE_ROUTES),
      },
      {
        path: 'me/leave',
        canActivate: [employeeGuard],
        loadChildren: () => import('./features/leave/routes').then((m) => m.LEAVE_ME_ROUTES),
      },
      {
        path: 'lifecycle',
        loadChildren: () => import('./features/lifecycle/routes').then((m) => m.LIFECYCLE_ROUTES),
      },
      {
        path: 'me/tasks',
        loadChildren: () => import('./features/lifecycle/routes').then((m) => m.TASK_ME_ROUTES),
      },
      {
        path: 'announcements',
        loadChildren: () =>
          import('./features/notification/routes').then((m) => m.ANNOUNCEMENT_ROUTES),
      },
      {
        path: 'notifications',
        loadChildren: () =>
          import('./features/notification/routes').then((m) => m.NOTIFICATION_ROUTES),
      },
      {
        path: 'reminders',
        loadChildren: () => import('./features/notification/routes').then((m) => m.REMINDER_ROUTES),
      },
      {
        path: 'organization',
        loadChildren: () =>
          import('./features/organization/routes').then((m) => m.ORGANIZATION_ROUTES),
      },
      {
        path: 'compensations',
        loadChildren: () => import('./features/payroll/routes').then((m) => m.COMPENSATION_ROUTES),
      },
      {
        path: 'me/payslips',
        canActivate: [employeeGuard],
        loadChildren: () => import('./features/payroll/routes').then((m) => m.PAYROLL_ME_ROUTES),
      },
      {
        path: 'payroll',
        loadChildren: () => import('./features/payroll/routes').then((m) => m.PAYROLL_ROUTES),
      },
      {
        path: 'me/reviews',
        canActivate: [employeeGuard],
        loadChildren: () => import('./features/performance/routes').then((m) => m.REVIEW_ME_ROUTES),
      },
      {
        path: 'performance',
        loadChildren: () =>
          import('./features/performance/routes').then((m) => m.PERFORMANCE_ROUTES),
      },
      {
        path: 'promotions',
        loadChildren: () => import('./features/promotion/routes').then((m) => m.PROMOTION_ROUTES),
      },
      {
        path: 'recruitment',
        loadChildren: () =>
          import('./features/recruitment/routes').then((m) => m.RECRUITMENT_ROUTES),
      },
      {
        path: 'reports',
        loadChildren: () => import('./features/report/routes').then((m) => m.REPORT_ROUTES),
      },
      {
        path: 'hr-requests',
        loadChildren: () =>
          import('./features/selfservice/routes').then((m) => m.HR_REQUEST_ROUTES),
      },
      {
        path: 'team',
        loadChildren: () => import('./features/selfservice/routes').then((m) => m.TEAM_ROUTES),
      },
      {
        path: 'decisions',
        loadChildren: () => import('./features/selfservice/routes').then((m) => m.DECISION_ROUTES),
      },
      {
        path: 'home',
        loadChildren: () => import('./features/selfservice/routes').then((m) => m.HOME_ROUTES),
      },
      {
        path: 'me/requests',
        canActivate: [employeeGuard],
        loadChildren: () =>
          import('./features/selfservice/routes').then((m) => m.HR_REQUEST_ME_ROUTES),
      },
      {
        path: 'me/profile',
        canActivate: [employeeGuard],
        loadChildren: () => import('./features/selfservice/routes').then((m) => m.PROFILE_ROUTES),
      },
      {
        path: 'me/training',
        canActivate: [employeeGuard],
        loadChildren: () => import('./features/training/routes').then((m) => m.TRAINING_ME_ROUTES),
      },
      {
        path: 'training',
        loadChildren: () => import('./features/training/routes').then((m) => m.TRAINING_ROUTES),
      },
      {
        path: 'no-access',
        title: 'No access',
        component: StatusPage,
        data: {
          heading: 'You do not have access',
          message: 'Your account cannot open this page. Ask HR if you need it for your work.',
        },
      },
    ],
  },
  {
    path: '',
    loadComponent: () => import('./layouts/auth.layout').then((m) => m.AuthLayout),
    loadChildren: () => import('./features/auth/routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: '**',
    title: 'Page not found',
    component: StatusPage,
    data: {
      heading: 'Page not found',
      message: 'The address may be wrong, or the page may have moved.',
    },
  },
];
