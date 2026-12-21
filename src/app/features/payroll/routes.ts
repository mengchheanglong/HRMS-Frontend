import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/payroll.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const PAYROLL_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Payroll',
    canActivate: [permissionGuard(Permissions.PAYROLL_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'PayrollRunListPage', feature: 'payroll' },
  },
  {
    path: 'new',
    title: 'Payroll run create',
    canActivate: [permissionGuard(Permissions.PAYROLL_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'PayrollRunCreatePage', feature: 'payroll' },
  },
  {
    path: ':id',
    title: 'Payroll run detail',
    canActivate: [permissionGuard(Permissions.PAYROLL_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'PayrollRunDetailPage', feature: 'payroll' },
  },
  {
    path: ':id/entries/:entryId',
    title: 'Payroll entry',
    canActivate: [permissionGuard(Permissions.PAYROLL_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'PayrollEntryPage', feature: 'payroll' },
  },
];

export const COMPENSATION_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Compensation',
    canActivate: [permissionGuard(Permissions.COMPENSATION_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'CompensationListPage', feature: 'payroll' },
  },
  {
    path: 'new',
    title: 'Compensation form',
    canActivate: [permissionGuard(Permissions.COMPENSATION_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'CompensationFormPage', feature: 'payroll' },
  },
  {
    path: ':id',
    title: 'Compensation detail',
    canActivate: [permissionGuard(Permissions.COMPENSATION_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'CompensationDetailPage', feature: 'payroll' },
  },
];

export const PAYROLL_ME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'My payslips',
    loadComponent: placeholder,
    data: { placeholder: 'MyPayslipsPage', feature: 'payroll' },
  },
  {
    path: ':entryId',
    title: 'My payslip detail',
    loadComponent: placeholder,
    data: { placeholder: 'MyPayslipDetailPage', feature: 'payroll' },
  },
];
