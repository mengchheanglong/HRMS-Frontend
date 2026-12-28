import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

export const INTEGRATION_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Integration',
    canActivate: [permissionGuard(Permissions.INTEGRATION_READ)],
    loadComponent: () =>
      import('./pages/integration-status.page').then((m) => m.IntegrationStatusPage),
  },
  {
    path: 'log',
    title: 'Integration access log',
    canActivate: [permissionGuard(Permissions.INTEGRATION_READ_LOG)],
    loadComponent: () => import('./pages/access-log.page').then((m) => m.AccessLogPage),
  },
];
