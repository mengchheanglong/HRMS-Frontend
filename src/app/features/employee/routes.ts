import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const EMPLOYEE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Employees',
    canActivate: [permissionGuard(Permissions.EMPLOYEE_READ_ALL)],
    loadComponent: () => import('./pages/employee-list.page').then((m) => m.EmployeeListPage),
  },
  {
    path: 'new',
    title: 'New employee',
    canActivate: [permissionGuard(Permissions.EMPLOYEE_WRITE)],
    loadComponent: () => import('./pages/employee-form.page').then((m) => m.EmployeeFormPage),
  },
  {
    path: ':id',
    title: 'Employee',
    canActivate: [permissionGuard(Permissions.EMPLOYEE_READ_ALL)],
    loadComponent: () => import('./pages/employee-detail.page').then((m) => m.EmployeeDetailPage),
  },
  {
    path: ':id/edit',
    title: 'Edit employee',
    canActivate: [permissionGuard(Permissions.EMPLOYEE_WRITE)],
    loadComponent: () => import('./pages/employee-form.page').then((m) => m.EmployeeFormPage),
  },
];

export const SUBJECT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Subjects',
    canActivate: [permissionGuard(Permissions.EMPLOYEE_WRITE)],
    loadComponent: placeholder,
    data: { placeholder: 'SubjectListPage', feature: 'employee' },
  },
];

export const LECTURER_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Lecturers',
    canActivate: [permissionGuard(Permissions.EMPLOYEE_READ_ALL)],
    loadComponent: placeholder,
    data: { placeholder: 'LecturerQualificationPage', feature: 'employee' },
  },
];
