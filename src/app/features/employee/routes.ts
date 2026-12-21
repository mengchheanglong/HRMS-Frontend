import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/employee.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const EMPLOYEE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Employees',
    canActivate: [
      permissionGuard(Permissions.EMPLOYEE_READ_ALL, Permissions.EMPLOYEE_READ_DEPARTMENT),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'EmployeeListPage', feature: 'employee' },
  },
  {
    path: 'new',
    title: 'Employee form',
    canActivate: [permissionGuard(Permissions.EMPLOYEE_WRITE)],
    loadComponent: placeholder,
    data: { placeholder: 'EmployeeFormPage', feature: 'employee' },
  },
  {
    path: ':id',
    title: 'Employee detail',
    canActivate: [
      permissionGuard(Permissions.EMPLOYEE_READ_ALL, Permissions.EMPLOYEE_READ_DEPARTMENT),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'EmployeeDetailPage', feature: 'employee' },
  },
  {
    path: ':id/edit',
    title: 'Employee form',
    canActivate: [permissionGuard(Permissions.EMPLOYEE_WRITE)],
    loadComponent: placeholder,
    data: { placeholder: 'EmployeeFormPage', feature: 'employee' },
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
    canActivate: [
      permissionGuard(Permissions.EMPLOYEE_READ_ALL, Permissions.EMPLOYEE_READ_DEPARTMENT),
    ],
    loadComponent: placeholder,
    data: { placeholder: 'LecturerQualificationPage', feature: 'employee' },
  },
];
