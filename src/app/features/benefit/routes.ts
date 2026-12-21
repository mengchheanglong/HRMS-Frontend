import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/benefit.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const BENEFIT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Benefits',
    canActivate: [permissionGuard(Permissions.BENEFIT_READ)],
    loadComponent: placeholder,
    data: { placeholder: 'EnrollmentListPage', feature: 'benefit' },
  },
  {
    path: 'enroll',
    title: 'Enrollment form',
    canActivate: [permissionGuard(Permissions.BENEFIT_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'EnrollmentFormPage', feature: 'benefit' },
  },
  {
    path: 'types',
    title: 'Benefit type',
    canActivate: [permissionGuard(Permissions.BENEFIT_READ)],
    loadComponent: placeholder,
    data: { placeholder: 'BenefitTypePage', feature: 'benefit' },
  },
  {
    path: 'enrollments/:id',
    title: 'Enrollment detail',
    canActivate: [permissionGuard(Permissions.BENEFIT_READ)],
    loadComponent: placeholder,
    data: { placeholder: 'EnrollmentDetailPage', feature: 'benefit' },
  },
];

export const BENEFIT_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My benefits',
    loadComponent: placeholder,
    data: { placeholder: 'MyBenefitsPage', feature: 'benefit' },
  },
];
