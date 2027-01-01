import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

export const LEAVE_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My leave',
    loadComponent: () => import('./pages/my-leave.page').then((m) => m.MyLeavePage),
  },
  {
    path: 'new',
    title: 'Leave request form',
    loadComponent: () =>
      import('./pages/leave-request-form.page').then((m) => m.LeaveRequestFormPage),
  },
  {
    path: ':id',
    title: 'My leave detail',
    loadComponent: () => import('./pages/my-leave-detail.page').then((m) => m.MyLeaveDetailPage),
  },
];

export const LEAVE_ROUTES: Routes = [
  {
    path: 'approvals',
    title: 'Leave approvals',
    loadComponent: () => import('./pages/leave-approval.page').then((m) => m.LeaveApprovalPage),
  },
  {
    path: 'requests',
    title: 'Leave requests',
    canActivate: [permissionGuard(Permissions.LEAVE_READ_ALL, Permissions.LEAVE_READ_TEAM)],
    loadComponent: () =>
      import('./pages/leave-request-list.page').then((m) => m.LeaveRequestListPage),
  },
  {
    path: 'calendar',
    title: 'Leave calendar',
    canActivate: [permissionGuard(Permissions.LEAVE_READ_ALL, Permissions.LEAVE_READ_TEAM)],
    loadComponent: () => import('./pages/leave-calendar.page').then((m) => m.LeaveCalendarPage),
  },
  {
    path: 'balances',
    title: 'Leave balances',
    canActivate: [permissionGuard(Permissions.LEAVE_READ_ALL)],
    loadComponent: () => import('./pages/leave-balance.page').then((m) => m.LeaveBalancePage),
  },
  {
    path: 'types',
    title: 'Leave types',
    canActivate: [permissionGuard(Permissions.LEAVE_TYPE_MANAGE)],
    loadComponent: () => import('./pages/leave-type.page').then((m) => m.LeaveTypePage),
  },
  {
    path: 'requests/:id',
    title: 'Leave request detail',
    canActivate: [permissionGuard(Permissions.LEAVE_READ_ALL, Permissions.LEAVE_READ_TEAM)],
    loadComponent: () =>
      import('./pages/leave-request-detail.page').then((m) => m.LeaveRequestDetailPage),
  },
];
