import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/recruitment.md as you build it. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const CAREERS_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Careers at KIT',
    loadComponent: placeholder,
    data: { placeholder: 'JobListPage', feature: 'recruitment' },
  },
  {
    path: ':slug',
    title: 'Job detail',
    loadComponent: placeholder,
    data: { placeholder: 'JobDetailPage', feature: 'recruitment' },
  },
  {
    path: ':slug/submitted',
    title: 'Application submitted',
    loadComponent: placeholder,
    data: { placeholder: 'ApplicationSubmittedPage', feature: 'recruitment' },
  },
];

export const RECRUITMENT_ROUTES: Routes = [
  {
    path: 'openings',
    title: 'Job openings',
    canActivate: [permissionGuard(Permissions.RECRUITMENT_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'OpeningListPage', feature: 'recruitment' },
  },
  {
    path: 'applicants',
    title: 'Applicants',
    canActivate: [permissionGuard(Permissions.RECRUITMENT_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'ApplicantBoardPage', feature: 'recruitment' },
  },
  {
    path: 'interviews',
    title: 'Interviews',
    canActivate: [permissionGuard(Permissions.RECRUITMENT_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'InterviewCalendarPage', feature: 'recruitment' },
  },
  {
    path: 'openings/new',
    title: 'Opening form',
    canActivate: [permissionGuard(Permissions.RECRUITMENT_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'OpeningFormPage', feature: 'recruitment' },
  },
  {
    path: 'openings/:id',
    title: 'Opening detail',
    canActivate: [permissionGuard(Permissions.RECRUITMENT_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'OpeningDetailPage', feature: 'recruitment' },
  },
  {
    path: 'applicants/:id',
    title: 'Applicant detail',
    canActivate: [permissionGuard(Permissions.RECRUITMENT_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'ApplicantDetailPage', feature: 'recruitment' },
  },
];
