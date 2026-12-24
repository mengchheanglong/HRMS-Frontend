import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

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
  },
];

export const HR_REQUEST_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My requests',
    loadComponent: () => import('./pages/my-hr-requests.page').then((m) => m.MyHrRequestsPage),
  },
];

export const HR_REQUEST_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'HR requests',
    canActivate: [permissionGuard(Permissions.DOCUMENT_REQUEST_MANAGE)],
    loadComponent: () => import('./pages/hr-request-queue.page').then((m) => m.HrRequestQueuePage),
  },
  {
    path: ':id',
    title: 'HR request detail',
    canActivate: [permissionGuard(Permissions.DOCUMENT_REQUEST_MANAGE)],
    loadComponent: () =>
      import('./pages/hr-request-detail.page').then((m) => m.HrRequestDetailPage),
  },
];
