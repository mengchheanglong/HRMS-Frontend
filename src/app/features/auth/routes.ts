import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import {
  accessEndedGuard,
  authGuard,
  guestGuard,
  permissionGuard,
} from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/auth.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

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
    loadComponent: placeholder,
    data: { placeholder: 'UserListPage', feature: 'auth' },
  },
  {
    path: 'new',
    title: 'User form',
    canActivate: [permissionGuard(Permissions.USER_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'UserFormPage', feature: 'auth' },
  },
  {
    path: ':id',
    title: 'User detail',
    canActivate: [permissionGuard(Permissions.USER_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'UserDetailPage', feature: 'auth' },
  },
];
