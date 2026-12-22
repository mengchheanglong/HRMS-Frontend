/** Shapes from docs/features/notification.md in HRMS-Backend. */

export interface NotificationResponse {
  id: string;
  type: string;
  title: string;
  body: string;
  linkPath: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationQuery {
  page: number;
  size: number;
  unread: boolean | null;
}

export type AnnouncementAudience = 'ALL' | 'DEPARTMENTS' | 'EMPLOYEES';
export type AnnouncementStatus = 'DRAFT' | 'PUBLISHED' | 'WITHDRAWN';

export interface AnnouncementRequest {
  title: string;
  body: string;
  audience: AnnouncementAudience;
  departmentIds: string[];
  employeeIds: string[];
  expiresOn: string | null;
}

export interface UpdateAnnouncementRequest extends AnnouncementRequest {
  version: number;
}

export interface AnnouncementResponse extends UpdateAnnouncementRequest {
  id: string;
  status: AnnouncementStatus;
  publishedAt: string | null;
  recipientCount: number;
  readCount: number;
}

/**
 * One item of GET /me/announcements. The backend file does not describe this response yet,
 * so only the fields that the screen needs are listed. Confirm them before removing the mock.
 */
export interface MyAnnouncement {
  id: string;
  title: string;
  body: string;
  publishedAt: string;
}

export interface AnnouncementQuery {
  page: number;
  size: number;
  sort: string;
  status: string | null;
  q: string | null;
}

export const AUDIENCE_LABELS: Record<AnnouncementAudience, string> = {
  ALL: 'Everyone',
  DEPARTMENTS: 'Departments',
  EMPLOYEES: 'Employees',
};
