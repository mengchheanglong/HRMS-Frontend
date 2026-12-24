import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Stands in for the pages of docs/features/selfservice.md that are not built yet. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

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
    canActivate: [permissionGuard(Permissions.HR_REQUEST_MANAGE)],
    loadComponent: () => import('./pages/hr-request-queue.page').then((m) => m.HrRequestQueuePage),
  },
  {
    path: ':id',
    title: 'HR request detail',
    canActivate: [permissionGuard(Permissions.HR_REQUEST_MANAGE)],
    loadComponent: () =>
      import('./pages/hr-request-detail.page').then((m) => m.HrRequestDetailPage),
  },
];

export const TEAM_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My team',
    canActivate: [permissionGuard(Permissions.TEAM_READ)],
    loadComponent: placeholder,
    data: { placeholder: 'MyTeamPage', feature: 'selfservice' },
  },
];

export const DECISION_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Decisions',
    canActivate: [permissionGuard(Permissions.TEAM_READ, Permissions.LEAVE_DECIDE_ALL)],
    loadComponent: placeholder,
    data: { placeholder: 'DecisionInboxPage', feature: 'selfservice' },
  },
];
