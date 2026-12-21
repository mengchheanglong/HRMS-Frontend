import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/selfservice.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const HOME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Home',
    loadComponent: placeholder,
    data: { placeholder: 'HomePage', feature: 'selfservice' },
  },
];

export const PROFILE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My profile',
    loadComponent: placeholder,
    data: { placeholder: 'MyProfilePage', feature: 'selfservice' },
  },
];

export const DOCUMENT_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My documents',
    loadComponent: placeholder,
    data: { placeholder: 'MyDocumentRequestsPage', feature: 'selfservice' },
  },
];

export const DOCUMENT_REQUEST_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Document requests',
    canActivate: [permissionGuard(Permissions.DOCUMENT_REQUEST_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'DocumentRequestQueuePage', feature: 'selfservice' },
  },
  {
    path: ':id',
    title: 'Document request detail',
    canActivate: [permissionGuard(Permissions.DOCUMENT_REQUEST_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'DocumentRequestDetailPage', feature: 'selfservice' },
  },
];
