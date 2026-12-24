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
  type?: readonly string[];
}

/** The notification types, grouped into subjects that staff know. */
export const NOTIFICATION_TOPICS: readonly {
  label: string;
  icon: string;
  types: readonly string[];
}[] = [
  {
    label: 'Leave',
    icon: 'event_available',
    types: [
      'LEAVE_SUBMITTED',
      'LEAVE_DECIDED',
      'LEAVE_CANCELLATION_SUBMITTED',
      'LEAVE_CANCELLATION_DECIDED',
    ],
  },
  {
    label: 'Attendance corrections',
    icon: 'schedule',
    types: ['CORRECTION_SUBMITTED', 'CORRECTION_DECIDED'],
  },
  { label: 'Overtime', icon: 'more_time', types: ['OVERTIME_SUBMITTED', 'OVERTIME_DECIDED'] },
  { label: 'Payslips', icon: 'receipt_long', types: ['PAYSLIP_AVAILABLE'] },
  {
    label: 'HR requests',
    icon: 'description',
    types: ['HR_REQUEST_IN_REVIEW', 'HR_REQUEST_DECIDED'],
  },
  { label: 'Tasks', icon: 'checklist', types: ['TASK_ASSIGNED', 'TASK_DUE'] },
  { label: 'Contracts', icon: 'history_edu', types: ['CONTRACT_EXPIRING'] },
  {
    label: 'Promotions',
    icon: 'trending_up',
    types: ['PROMOTION_SUBMITTED', 'PROMOTION_DECIDED', 'PROMOTION_DUE', 'SALARY_REVIEW_NEEDED'],
  },
  {
    label: 'Reviews',
    icon: 'star_outline',
    types: ['REVIEW_OPEN', 'REVIEW_DUE', 'REVIEW_FINALIZED'],
  },
  {
    label: 'Training',
    icon: 'school',
    types: ['TRAINING_DECIDED', 'TRAINING_REMINDER', 'DEVELOPMENT_ASSIGNED'],
  },
  {
    label: 'Recruitment',
    icon: 'person_search',
    types: ['APPLICATION_RECEIVED', 'APPLICANT_STAGE_CHANGED'],
  },
  { label: 'Announcements', icon: 'campaign', types: ['ANNOUNCEMENT'] },
];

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
