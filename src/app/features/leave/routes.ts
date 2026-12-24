import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/leave.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const LEAVE_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My leave',
    loadComponent: placeholder,
    data: { placeholder: 'MyLeavePage', feature: 'leave' },
  },
  {
    path: 'new',
    title: 'Leave request form',
    loadComponent: placeholder,
    data: { placeholder: 'LeaveRequestFormPage', feature: 'leave' },
  },
  {
    path: ':id',
    title: 'My leave detail',
    loadComponent: placeholder,
    data: { placeholder: 'MyLeaveDetailPage', feature: 'leave' },
  },
];

export const LEAVE_ROUTES: Routes = [
  {
    path: 'approvals',
    title: 'Leave approvals',
    loadComponent: placeholder,
    data: { placeholder: 'LeaveApprovalPage', feature: 'leave' },
  },
  {
    path: 'requests',
    title: 'Leave requests',
    canActivate: [permissionGuard(Permissions.LEAVE_READ_ALL, Permissions.LEAVE_READ_TEAM)],
    loadComponent: placeholder,
    data: { placeholder: 'LeaveRequestListPage', feature: 'leave' },
  },
  {
    path: 'calendar',
    title: 'Leave calendar',
    canActivate: [permissionGuard(Permissions.LEAVE_READ_ALL, Permissions.LEAVE_READ_TEAM)],
    loadComponent: placeholder,
    data: { placeholder: 'LeaveCalendarPage', feature: 'leave' },
  },
  {
    path: 'balances',
    title: 'Leave balances',
    canActivate: [permissionGuard(Permissions.LEAVE_READ_ALL)],
    loadComponent: placeholder,
    data: { placeholder: 'LeaveBalancePage', feature: 'leave' },
  },
  {
    path: 'types',
    title: 'Leave types',
    canActivate: [permissionGuard(Permissions.LEAVE_TYPE_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'LeaveTypePage', feature: 'leave' },
  },
  {
    path: 'requests/:id',
    title: 'Leave request detail',
    canActivate: [permissionGuard(Permissions.LEAVE_READ_ALL, Permissions.LEAVE_READ_TEAM)],
    loadComponent: placeholder,
    data: { placeholder: 'LeaveRequestDetailPage', feature: 'leave' },
  },
];
