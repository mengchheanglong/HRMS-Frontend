import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import {
  accessEndedGuard,
  authGuard,
  guestGuard,
  permissionGuard,
} from '../../core/guards/session.guards';

import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';

export const AUTH_ROUTES: Routes = [
  {
    path: 'login',
    title: 'Sign in',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'change-password',
    title: 'Change password',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/change-password.page').then((m) => m.ChangePasswordPage),
  },
  {
    path: 'access-ended',
    title: 'No access',
    canActivate: [accessEndedGuard],
    loadComponent: () => import('./pages/access-ended.page').then((m) => m.AccessEndedPage),
  },
];

export const USER_ADMIN_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'User accounts',
    canActivate: [permissionGuard(Permissions.USER_MANAGE)],
    loadComponent: () => import('./pages/user-list.page').then((m) => m.UserListPage),
  },
  {
    path: 'new',
    title: 'User form',
    canActivate: [permissionGuard(Permissions.USER_MANAGE)],
    loadComponent: () => import('./pages/user-form.page').then((m) => m.UserFormPage),
    canDeactivate: [unsavedChangesGuard],
  },
  {
    path: ':id',
    title: 'User detail',
    canActivate: [permissionGuard(Permissions.USER_MANAGE)],
    loadComponent: () => import('./pages/user-detail.page').then((m) => m.UserDetailPage),
    canDeactivate: [unsavedChangesGuard],
  },
];
