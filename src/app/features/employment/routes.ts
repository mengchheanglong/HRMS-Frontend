import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/employment.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const APPOINTMENT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Appointments',
    canActivate: [permissionGuard(Permissions.EMPLOYMENT_WRITE)],
    loadComponent: placeholder,
    data: { placeholder: 'AppointmentListPage', feature: 'employment' },
  },
  {
    path: 'new',
    title: 'Plan an appointment',
    canActivate: [permissionGuard(Permissions.EMPLOYMENT_WRITE)],
    loadComponent: placeholder,
    data: { placeholder: 'AppointmentFormPage', feature: 'employment' },
  },
  {
    path: ':id',
    title: 'Appointment detail',
    canActivate: [permissionGuard(Permissions.EMPLOYMENT_WRITE)],
    loadComponent: placeholder,
    data: { placeholder: 'AppointmentDetailPage', feature: 'employment' },
  },
];

export const EMPLOYMENT_STATUS_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Employment status',
    canActivate: [permissionGuard(Permissions.EMPLOYMENT_WRITE)],
    loadComponent: placeholder,
    data: { placeholder: 'StatusChangePage', feature: 'employment' },
  },
];
