import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

export const CONTRACT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Contracts',
    canActivate: [permissionGuard(Permissions.CONTRACT_MANAGE)],
    loadComponent: () =>
      import('./pages/contract-list.page').then((m) => m.ContractListPage),
  },
  {
    path: 'new',
    title: 'Contract form',
    canActivate: [permissionGuard(Permissions.CONTRACT_MANAGE)],
    loadComponent: () =>
      import('./pages/contract-form.page').then((m) => m.ContractFormPage),
  },
  {
    path: 'expiring',
    title: 'Expiring contracts',
    canActivate: [permissionGuard(Permissions.CONTRACT_MANAGE)],
    loadComponent: () =>
      import('./pages/expiring-contracts.page').then((m) => m.ExpiringContractsPage),
  },
  {
    path: ':id',
    title: 'Contract detail',
    canActivate: [permissionGuard(Permissions.CONTRACT_MANAGE)],
    loadComponent: () =>
      import('./pages/contract-detail.page').then((m) => m.ContractDetailPage),
  },
];
