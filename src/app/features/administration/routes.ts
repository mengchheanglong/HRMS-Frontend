import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/administration.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const SETTINGS_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Settings',
    canActivate: [
      permissionGuard(
        Permissions.SETTING_SYSTEM,
        Permissions.SETTING_HR,
        Permissions.SETTING_PAYROLL,
      ),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'SettingsPage', feature: 'administration' },
  },
];

export const AUDIT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Audit log',
    canActivate: [
      permissionGuard(Permissions.AUDIT_READ_BUSINESS, Permissions.AUDIT_READ_TECHNICAL),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'AuditLogPage', feature: 'administration' },
  },
  {
    path: ':id',
    title: 'Audit detail',
    canActivate: [
      permissionGuard(Permissions.AUDIT_READ_BUSINESS, Permissions.AUDIT_READ_TECHNICAL),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'AuditDetailPage', feature: 'administration' },
  },
];
