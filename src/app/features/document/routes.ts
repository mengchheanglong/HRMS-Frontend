import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/document.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const DOCUMENT_ROUTES: Routes = [
  {
    path: ':id',
    title: 'Document detail',
    canActivate: [permissionGuard(Permissions.DOCUMENT_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'DocumentDetailPage', feature: 'document' },
  },
];

export const EMPLOYEE_DOCUMENT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Employee documents',
    canActivate: [permissionGuard(Permissions.DOCUMENT_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'EmployeeDocumentsPage', feature: 'document' },
  },
];

export const DOCUMENT_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My documents',
    loadComponent: placeholder,
    data: { placeholder: 'MyDocumentsPage', feature: 'document' },
  },
];
