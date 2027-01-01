import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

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
    loadComponent: () => import('./pages/settings.page').then((m) => m.SettingsPage),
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
    loadComponent: () => import('./pages/audit-log.page').then((m) => m.AuditLogPage),
  },
  {
    path: ':id',
    title: 'Audit event',
    canActivate: [
      permissionGuard(Permissions.AUDIT_READ_BUSINESS, Permissions.AUDIT_READ_TECHNICAL),
    ],
    loadComponent: () => import('./pages/audit-detail.page').then((m) => m.AuditDetailPage),
  },
];
