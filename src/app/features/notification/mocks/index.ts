import { MockEndpoint } from '../../../core/interceptors/mock.interceptor';
import { NotificationResponse } from '../models/notification.model';

/** Development answers for endpoints that are not ready. Remove each one when its endpoint is merged. */

const notifications: NotificationResponse[] = [
  {
    id: 'n-1',
    type: 'LEAVE_DECIDED',
    title: 'Your leave request was decided',
    body: 'Open My leave to see the result.',
    linkPath: '/me/leave',
    read: false,
    createdAt: '2027-01-15T01:30:00Z',
  },
  {
    id: 'n-2',
    type: 'HR_REQUEST_IN_REVIEW',
    title: 'Your HR request is in review',
    body: 'Open My requests to follow it.',
    linkPath: '/me/requests',
    read: true,
    createdAt: '2027-01-12T03:00:00Z',
  },
];

const page = <T>(data: T[]) => ({
  data,
  meta: { page: 0, size: 20, totalElements: data.length, totalPages: 1 },
});

export const NOTIFICATION_MOCKS: MockEndpoint[] = [
  { method: 'GET', path: /\/me\/notifications/, body: page(notifications) },
  { method: 'GET', path: /\/me\/notifications\/unread-count/, body: { data: { count: 1 } } },
  { method: 'POST', path: /\/me\/notifications\/read-all/, body: null },
  { method: 'POST', path: /\/me\/notifications\/[^/]+\/read/, body: null },
];
