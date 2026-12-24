import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';

/** Stands in for the page of docs/features/notification.md that is not built yet. */
const placeholder = () =>
  import('../../shared/components/placeholder.page').then((m) => m.PlaceholderPage);

export const NOTIFICATION_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Notifications',
    loadComponent: () =>
      import('./pages/notification-list.page').then((m) => m.NotificationListPage),
  },
];

export const ANNOUNCEMENT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Announcements',
    loadComponent: () =>
      import('./pages/announcement-list.page').then((m) => m.AnnouncementListPage),
  },
  {
    path: 'new',
    title: 'Announcement form',
    canActivate: [permissionGuard(Permissions.ANNOUNCEMENT_MANAGE)],
    loadComponent: () =>
      import('./pages/announcement-form.page').then((m) => m.AnnouncementFormPage),
    canDeactivate: [unsavedChangesGuard],
  },
  {
    path: ':id',
    title: 'Announcement detail',
    canActivate: [permissionGuard(Permissions.ANNOUNCEMENT_MANAGE)],
    loadComponent: () =>
      import('./pages/announcement-detail.page').then((m) => m.AnnouncementDetailPage),
    canDeactivate: [unsavedChangesGuard],
  },
];

export const REMINDER_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Reminders',
    canActivate: [permissionGuard(Permissions.REMINDER_READ)],
    loadComponent: placeholder,
    data: { placeholder: 'ReminderPage', feature: 'notification' },
  },
];
