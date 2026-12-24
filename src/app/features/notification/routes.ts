import { Routes } from '@angular/router';
import { Permissions } from '../../core/config/permissions';
import { permissionGuard } from '../../core/guards/session.guards';

/** Replace each placeholder with the page from docs/features/notification.md as you build it. */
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
    loadComponent: placeholder,
    data: { placeholder: 'AnnouncementListPage', feature: 'notification' },
  },
  {
    path: 'new',
    title: 'Announcement form',
    canActivate: [permissionGuard(Permissions.ANNOUNCEMENT_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'AnnouncementFormPage', feature: 'notification' },
  },
  {
    path: ':id',
    title: 'Announcement detail',
    canActivate: [permissionGuard(Permissions.ANNOUNCEMENT_MANAGE)],
    loadComponent: placeholder,
    data: { placeholder: 'AnnouncementDetailPage', feature: 'notification' },
  },
];
