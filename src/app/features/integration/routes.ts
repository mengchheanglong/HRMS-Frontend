import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/integration.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const INTEGRATION_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Integration',
    canActivate: [permissionGuard(Permissions.INTEGRATION_READ)],
    loadComponent: placeholder,
    data: { placeholder: 'IntegrationStatusPage', feature: 'integration' },
  },
  {
    path: 'log',
    title: 'Integration access log',
    canActivate: [permissionGuard(Permissions.INTEGRATION_READ_LOG)],
    loadComponent: placeholder,
    data: { placeholder: 'AccessLogPage', feature: 'integration' },
  },
];
