import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/organization.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const ORGANIZATION_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Organization',
    canActivate: [permissionGuard(Permissions.ORGANIZATION_WRITE)],
    loadComponent: placeholder,
    data: { placeholder: 'OrganizationTreePage', feature: 'organization' },
  },
  {
    path: 'positions',
    title: 'Positions',
    canActivate: [permissionGuard(Permissions.ORGANIZATION_WRITE)],
    loadComponent: placeholder,
    data: { placeholder: 'PositionListPage', feature: 'organization' },
  },
  {
    path: 'reporting-lines',
    title: 'Reporting lines',
    canActivate: [permissionGuard(Permissions.ORGANIZATION_WRITE)],
    loadComponent: placeholder,
    data: { placeholder: 'ReportingLinePage', feature: 'organization' },
  },
  {
    path: 'departments/:id',
    title: 'Department detail',
    canActivate: [permissionGuard(Permissions.ORGANIZATION_WRITE)],
    loadComponent: placeholder,
    data: { placeholder: 'DepartmentDetailPage', feature: 'organization' },
  },
];
