import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';

export const HOME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Home',
    loadComponent: () => import('./pages/home.page').then((m) => m.HomePage),
  },
];

export const PROFILE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My profile',
    loadComponent: () => import('./pages/my-profile.page').then((m) => m.MyProfilePage),
    canDeactivate: [unsavedChangesGuard],
  },
];

export const DOCUMENT_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My documents',
    loadComponent: () =>
      import('./pages/my-document-requests.page').then((m) => m.MyDocumentRequestsPage),
  },
];

export const DOCUMENT_REQUEST_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Document requests',
    canActivate: [permissionGuard(Permissions.DOCUMENT_REQUEST_MANAGE)],
    loadComponent: () =>
      import('./pages/document-request-queue.page').then((m) => m.DocumentRequestQueuePage),
  },
  {
    path: ':id',
    title: 'Document request detail',
    canActivate: [permissionGuard(Permissions.DOCUMENT_REQUEST_MANAGE)],
    loadComponent: () =>
      import('./pages/document-request-detail.page').then((m) => m.DocumentRequestDetailPage),
  },
];
