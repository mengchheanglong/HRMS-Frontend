import { MockEndpoint } from '../../../core/interceptors/mock.interceptor';
import {
  AnnouncementResponse,
  MyAnnouncement,
  NotificationResponse,
} from '../models/notification.model';

/** Development answers for endpoints that are not ready. Remove each one when its endpoint is merged. */

export const notifications: NotificationResponse[] = [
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
    id: 'n-3',
    type: 'HR_REQUEST_IN_REVIEW',
    title: 'Your HR request is in review',
    body: 'Open My requests to follow it.',
    linkPath: '/me/requests',
    read: true,
    createdAt: '2027-01-13T03:00:00Z',
  },
  {
    id: 'n-2',
    type: 'ANNOUNCEMENT',
    title: 'New announcement',
    body: 'Orientation for new staff.',
    linkPath: '/announcements',
    read: true,
    createdAt: '2027-01-12T03:00:00Z',
  },
];

const mine: MyAnnouncement[] = [
  {
    id: 'a-2',
    title: 'Orientation for new staff',
    body: 'Orientation starts at 08:30 in the main hall.\nBring your staff card.',
    publishedAt: '2027-01-12T03:00:00Z',
  },
];

const draft: AnnouncementResponse = {
  id: 'a-1',
  title: 'Holiday calendar for review',
  body: 'Please review the proposed holiday calendar.',
  audience: 'ALL',
  departmentIds: [],
  employeeIds: [],
  expiresOn: null,
  status: 'DRAFT',
  publishedAt: null,
  recipientCount: 0,
  readCount: 0,
  version: 1,
};

const published: AnnouncementResponse = {
  ...draft,
  id: 'a-2',
  title: mine[0].title,
  body: mine[0].body,
  status: 'PUBLISHED',
  publishedAt: mine[0].publishedAt,
  recipientCount: 42,
  readCount: 17,
};

const page = <T>(data: T[]) => ({
  data,
  meta: { page: 0, size: 20, totalElements: data.length, totalPages: 1 },
});

export const NOTIFICATION_MOCKS: MockEndpoint[] = [
  { method: 'GET', path: /\/me\/notifications/, body: page(notifications) },
  { method: 'GET', path: /\/me\/notifications\/unread-count/, body: { data: { count: 1 } } },
  { method: 'POST', path: /\/me\/notifications\/read-all/, body: null },
  { method: 'POST', path: /\/me\/notifications\/[^/]+\/read/, body: null },
  { method: 'GET', path: /\/me\/announcements/, body: page(mine) },
  { method: 'GET', path: /\/announcements/, body: page([draft, published]) },
  { method: 'POST', path: /\/announcements/, body: { data: draft } },
  { method: 'GET', path: /\/announcements\/a-2/, body: { data: published } },
  { method: 'GET', path: /\/announcements\/[^/]+/, body: { data: draft } },
  { method: 'PUT', path: /\/announcements\/[^/]+/, body: { data: draft } },
  { method: 'POST', path: /\/announcements\/[^/]+\/publish/, body: { data: published } },
  {
    method: 'POST',
    path: /\/announcements\/[^/]+\/withdraw/,
    body: { data: { ...published, status: 'WITHDRAWN' } },
  },
];
