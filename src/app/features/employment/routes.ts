import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

export const APPOINTMENT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Appointments',
    canActivate: [permissionGuard(Permissions.EMPLOYMENT_WRITE)],
    loadComponent: () =>
      import('./pages/appointment-list.page').then((m) => m.AppointmentListPage),
  },
  {
    path: 'new',
    title: 'Plan an appointment',
    canActivate: [permissionGuard(Permissions.EMPLOYMENT_WRITE)],
    loadComponent: () =>
      import('./pages/appointment-form.page').then((m) => m.AppointmentFormPage),
  },
  {
    path: ':id',
    title: 'Appointment detail',
    canActivate: [permissionGuard(Permissions.EMPLOYMENT_WRITE)],
    loadComponent: () =>
      import('./pages/appointment-detail.page').then((m) => m.AppointmentDetailPage),
  },
];

export const EMPLOYMENT_STATUS_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Employment status',
    canActivate: [permissionGuard(Permissions.EMPLOYMENT_WRITE)],
    loadComponent: () => import('./pages/status-change.page').then((m) => m.StatusChangePage),
  },
];
