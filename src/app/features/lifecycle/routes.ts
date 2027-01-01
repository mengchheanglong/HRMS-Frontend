import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

export const TASK_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My tasks',
    loadComponent: () => import('./pages/my-tasks.page').then((m) => m.MyTasksPage),
  },
];

export const LIFECYCLE_ROUTES: Routes = [
  {
    path: 'checklists',
    title: 'Onboarding and exit',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: () => import('./pages/checklist-list.page').then((m) => m.ChecklistListPage),
  },
  {
    path: 'templates',
    title: 'Templates',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: () => import('./pages/template-list.page').then((m) => m.TemplateListPage),
  },
  {
    path: 'departures',
    title: 'Departures',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: () => import('./pages/departure-list.page').then((m) => m.DepartureListPage),
  },
  {
    path: 'equipment',
    title: 'Equipment',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: () => import('./pages/equipment.page').then((m) => m.EquipmentPage),
  },
  {
    path: 'departures/new',
    title: 'Departure form',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: () => import('./pages/departure-form.page').then((m) => m.DepartureFormPage),
  },
  {
    path: 'checklists/:id',
    title: 'Checklist detail',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: () =>
      import('./pages/checklist-detail.page').then((m) => m.ChecklistDetailPage),
  },
  {
    path: 'templates/:id',
    title: 'Template form',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: () => import('./pages/template-form.page').then((m) => m.TemplateFormPage),
  },
  {
    path: 'departures/:id',
    title: 'Departure detail',
    canActivate: [permissionGuard(Permissions.LIFECYCLE_MANAGE)],
    loadComponent: () =>
      import('./pages/departure-detail.page').then((m) => m.DepartureDetailPage),
  },
];
