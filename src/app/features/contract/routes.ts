import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/contract.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const CONTRACT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Contracts',
    canActivate: [permissionGuard(Permissions.CONTRACT_READ_ALL)],
    loadComponent: placeholder,
    data: { placeholder: 'ContractListPage', feature: 'contract' },
  },
  {
    path: 'new',
    title: 'Contract form',
    canActivate: [permissionGuard(Permissions.CONTRACT_WRITE)],
    loadComponent: placeholder,
    data: { placeholder: 'ContractFormPage', feature: 'contract' },
  },
  {
    path: 'expiring',
    title: 'Expiring contracts',
    canActivate: [permissionGuard(Permissions.CONTRACT_READ_ALL)],
    loadComponent: placeholder,
    data: { placeholder: 'ExpiringContractsPage', feature: 'contract' },
  },
  {
    path: ':id',
    title: 'Contract detail',
    canActivate: [permissionGuard(Permissions.CONTRACT_READ_ALL)],
    loadComponent: placeholder,
    data: { placeholder: 'ContractDetailPage', feature: 'contract' },
  },
];
