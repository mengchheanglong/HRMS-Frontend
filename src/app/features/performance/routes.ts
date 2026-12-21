import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/performance.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const PERFORMANCE_ROUTES: Routes = [
  {
    path: 'cycles',
    title: 'Review cycles',
    canActivate: [
      permissionGuard(Permissions.PERFORMANCE_MANAGE, Permissions.PERFORMANCE_REVIEW_DEPARTMENT),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'CycleListPage', feature: 'performance' },
  },
  {
    path: 'reviews',
    title: 'Reviews',
    canActivate: [
      permissionGuard(Permissions.PERFORMANCE_MANAGE, Permissions.PERFORMANCE_REVIEW_DEPARTMENT),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'ReviewListPage', feature: 'performance' },
  },
  {
    path: 'plans',
    title: 'Improvement plans',
    canActivate: [
      permissionGuard(Permissions.PERFORMANCE_MANAGE, Permissions.PERFORMANCE_REVIEW_DEPARTMENT),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'PlanListPage', feature: 'performance' },
  },
  {
    path: 'cycles/new',
    title: 'Cycle form',
    canActivate: [permissionGuard(Permissions.PERFORMANCE_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'CycleFormPage', feature: 'performance' },
  },
  {
    path: 'cycles/:id',
    title: 'Cycle detail',
    canActivate: [
      permissionGuard(Permissions.PERFORMANCE_MANAGE, Permissions.PERFORMANCE_REVIEW_DEPARTMENT),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'CycleDetailPage', feature: 'performance' },
  },
  {
    path: 'reviews/:id',
    title: 'Review',
    canActivate: [
      permissionGuard(Permissions.PERFORMANCE_MANAGE, Permissions.PERFORMANCE_REVIEW_DEPARTMENT),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'ReviewPage', feature: 'performance' },
  },
  {
    path: 'plans/:id',
    title: 'Plan detail',
    canActivate: [
      permissionGuard(Permissions.PERFORMANCE_MANAGE, Permissions.PERFORMANCE_REVIEW_DEPARTMENT),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'PlanDetailPage', feature: 'performance' },
  },
];

export const REVIEW_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My reviews',
    loadComponent: placeholder,
    data: { placeholder: 'MyReviewsPage', feature: 'performance' },
  },
  {
    path: ':id',
    title: 'My review',
    loadComponent: placeholder,
    data: { placeholder: 'MyReviewPage', feature: 'performance' },
  },
];
