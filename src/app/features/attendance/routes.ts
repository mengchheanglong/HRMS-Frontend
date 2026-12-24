import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/attendance.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const ATTENDANCE_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My attendance',
    loadComponent: placeholder,
    data: { placeholder: 'MyAttendancePage', feature: 'attendance' },
  },
];

export const OVERTIME_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My overtime',
    loadComponent: placeholder,
    data: { placeholder: 'MyOvertimePage', feature: 'attendance' },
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
    loadComponent: placeholder,
    data: { placeholder: 'AttendanceListPage', feature: 'attendance' },
  },
  {
    path: 'corrections',
    title: 'Attendance corrections',
    canActivate: [
      permissionGuard(Permissions.ATTENDANCE_CORRECT, Permissions.ATTENDANCE_READ_TEAM),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'CorrectionQueuePage', feature: 'attendance' },
  },
  {
    path: ':employeeId/:date',
    title: 'Attendance detail',
    canActivate: [
      permissionGuard(Permissions.ATTENDANCE_READ_ALL, Permissions.ATTENDANCE_READ_TEAM),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'AttendanceDetailPage', feature: 'attendance' },
  },
];

export const OVERTIME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Overtime approvals',
    loadComponent: placeholder,
    data: { placeholder: 'OvertimeApprovalPage', feature: 'attendance' },
  },
];

export const SCHEDULE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Work schedules',
    canActivate: [permissionGuard(Permissions.SCHEDULE_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'WorkSchedulePage', feature: 'attendance' },
  },
];

export const HOLIDAY_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Holidays',
    canActivate: [permissionGuard(Permissions.CALENDAR_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'HolidayPage', feature: 'attendance' },
  },
];
