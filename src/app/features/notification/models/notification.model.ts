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
  {
    label: 'HR requests',
    icon: 'description',
    types: ['HR_REQUEST_IN_REVIEW', 'HR_REQUEST_DECIDED'],
  },
];
