import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

export const DOCUMENT_ROUTES: Routes = [
  {
    path: ':id',
    title: 'Document detail',
    canActivate: [permissionGuard(Permissions.DOCUMENT_MANAGE)],
    loadComponent: () =>
      import('./pages/document-detail.page').then((m) => m.DocumentDetailPage),
  },
];

export const EMPLOYEE_DOCUMENT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Employee documents',
    canActivate: [permissionGuard(Permissions.DOCUMENT_MANAGE)],
    loadComponent: () =>
      import('./pages/employee-documents.page').then((m) => m.EmployeeDocumentsPage),
  },
];

export const DOCUMENT_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My documents',
    loadComponent: () =>
      import('./pages/my-documents.page').then((m) => m.MyDocumentsPage),
  },
];
