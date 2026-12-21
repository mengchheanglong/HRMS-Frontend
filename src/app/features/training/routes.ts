import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/training.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const TRAINING_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Training programs',
    loadComponent: placeholder,
    data: { placeholder: 'ProgramCatalogPage', feature: 'training' },
  },
  {
    path: 'manage/programs',
    title: 'Program manage',
    canActivate: [permissionGuard(Permissions.TRAINING_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'ProgramManagePage', feature: 'training' },
  },
  {
    path: 'manage/participants',
    title: 'Training participants',
    canActivate: [permissionGuard(Permissions.TRAINING_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'ParticipationPage', feature: 'training' },
  },
  {
    path: 'manage/activities',
    title: 'Activity',
    canActivate: [permissionGuard(Permissions.TRAINING_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'ActivityPage', feature: 'training' },
  },
  {
    path: ':id',
    title: 'Program detail',
    loadComponent: placeholder,
    data: { placeholder: 'ProgramDetailPage', feature: 'training' },
  },
];

export const TRAINING_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My training',
    loadComponent: placeholder,
    data: { placeholder: 'MyTrainingPage', feature: 'training' },
  },
];
