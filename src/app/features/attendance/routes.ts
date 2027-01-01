import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

export const ATTENDANCE_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My attendance',
    loadComponent: () =>
      import('./pages/my-attendance.page').then((m) => m.MyAttendancePage),
  },
];

export const OVERTIME_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My overtime',
    loadComponent: () =>
      import('./pages/my-overtime.page').then((m) => m.MyOvertimePage),
  },
];

export const ATTENDANCE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Attendance',
    canActivate: [
      permissionGuard(Permissions.ATTENDANCE_READ_ALL, Permissions.ATTENDANCE_READ_TEAM),
    ],
    loadComponent: () =>
      import('./pages/attendance-list.page').then((m) => m.AttendanceListPage),
  },
  {
    path: 'corrections',
    title: 'Attendance corrections',
    canActivate: [
      permissionGuard(Permissions.ATTENDANCE_CORRECT, Permissions.ATTENDANCE_READ_TEAM),
    ],
    loadComponent: () =>
      import('./pages/correction-queue.page').then((m) => m.CorrectionQueuePage),
  },
  {
    path: ':employeeId/:date',
    title: 'Attendance detail',
    canActivate: [
      permissionGuard(Permissions.ATTENDANCE_READ_ALL, Permissions.ATTENDANCE_READ_TEAM),
    ],
    loadComponent: () =>
      import('./pages/attendance-detail.page').then((m) => m.AttendanceDetailPage),
  },
];

export const OVERTIME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Overtime approvals',
    loadComponent: () =>
      import('./pages/overtime-approval.page').then((m) => m.OvertimeApprovalPage),
  },
];

export const SCHEDULE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Work schedules',
    canActivate: [permissionGuard(Permissions.SCHEDULE_MANAGE)],
    loadComponent: () =>
      import('./pages/work-schedule.page').then((m) => m.WorkSchedulePage),
  },
];

export const HOLIDAY_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Holidays',
    canActivate: [permissionGuard(Permissions.CALENDAR_MANAGE)],
    loadComponent: () =>
      import('./pages/holiday.page').then((m) => m.HolidayPage),
  },
];
