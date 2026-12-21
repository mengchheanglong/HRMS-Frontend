import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/promotion.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const PROMOTION_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Promotions',
    canActivate: [
      permissionGuard(Permissions.PROMOTION_REQUEST_ALL, Permissions.PROMOTION_REQUEST_DEPARTMENT),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'PromotionListPage', feature: 'promotion' },
  },
  {
    path: 'new',
    title: 'Promotion form',
    canActivate: [
      permissionGuard(Permissions.PROMOTION_REQUEST_ALL, Permissions.PROMOTION_REQUEST_DEPARTMENT),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'PromotionFormPage', feature: 'promotion' },
  },
  {
    path: 'salary-reviews',
    title: 'Salary reviews',
    canActivate: [permissionGuard(Permissions.PROMOTION_SALARY_REVIEW)],
    loadComponent: placeholder,
    data: { placeholder: 'SalaryReviewPage', feature: 'promotion' },
  },
  {
    path: ':id',
    title: 'Promotion detail',
    canActivate: [
      permissionGuard(Permissions.PROMOTION_REQUEST_ALL, Permissions.PROMOTION_REQUEST_DEPARTMENT),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'PromotionDetailPage', feature: 'promotion' },
  },
];
