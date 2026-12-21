import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/lifecycle.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const TASK_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My tasks',
    loadComponent: placeholder,
    data: { placeholder: 'MyTasksPage', feature: 'lifecycle' },
  },
];

export const LIFECYCLE_ROUTES: Routes = [
  {
    path: 'checklists',
    title: 'Onboarding and exit',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'ChecklistListPage', feature: 'lifecycle' },
  },
  {
    path: 'templates',
    title: 'Templates',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'TemplateListPage', feature: 'lifecycle' },
  },
  {
    path: 'departures',
    title: 'Departures',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'DepartureListPage', feature: 'lifecycle' },
  },
  {
    path: 'equipment',
    title: 'Equipment',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'EquipmentPage', feature: 'lifecycle' },
  },
  {
    path: 'departures/new',
    title: 'Departure form',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'DepartureFormPage', feature: 'lifecycle' },
  },
  {
    path: 'checklists/:id',
    title: 'Checklist detail',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'ChecklistDetailPage', feature: 'lifecycle' },
  },
  {
    path: 'templates/:id',
    title: 'Template form',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'TemplateFormPage', feature: 'lifecycle' },
  },
  {
    path: 'departures/:id',
    title: 'Departure detail',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'DepartureDetailPage', feature: 'lifecycle' },
  },
];
