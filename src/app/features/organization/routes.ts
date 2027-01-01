import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

export const ORGANIZATION_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Organization',
    canActivate: [permissionGuard(Permissions.ORGANIZATION_WRITE)],
    loadComponent: () =>
      import('./pages/organization-tree.page').then((m) => m.OrganizationTreePage),
  },
  {
    path: 'positions',
    title: 'Positions',
    canActivate: [permissionGuard(Permissions.ORGANIZATION_WRITE)],
    loadComponent: () => import('./pages/position-list.page').then((m) => m.PositionListPage),
  },
  {
    path: 'reporting-lines',
    title: 'Reporting lines',
    canActivate: [permissionGuard(Permissions.ORGANIZATION_WRITE)],
    loadComponent: () => import('./pages/reporting-line.page').then((m) => m.ReportingLinePage),
  },
  {
    path: 'departments/:id',
    title: 'Department detail',
    canActivate: [permissionGuard(Permissions.ORGANIZATION_WRITE)],
    loadComponent: () =>
      import('./pages/department-detail.page').then((m) => m.DepartmentDetailPage),
  },
];
