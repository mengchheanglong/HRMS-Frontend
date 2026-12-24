import { Permission, Permissions } from './permissions';

export interface NavigationItem {
  path: string;
  label: string;
  icon: string;
  /** Any one of these is enough. Empty means every signed-in user. */
  permissions: readonly Permission[];
  /** Shown only to accounts that are linked to an employee. */
  employeeOnly?: boolean;
}

export interface NavigationGroup {
  label: string;
  items: readonly NavigationItem[];
}

/** Every menu entry. The permissions match the guards in the features' routes.ts. */
export const NAVIGATION: readonly NavigationGroup[] = [
  {
    label: 'My workspace',
    items: [
      { path: '/home', label: 'Home', icon: 'home', permissions: [] },
      {
        path: '/me/profile',
        label: 'My profile',
        icon: 'badge',
        permissions: [],
        employeeOnly: true,
      },
      {
        path: '/me/attendance',
        label: 'My attendance',
        icon: 'schedule',
        permissions: [],
        employeeOnly: true,
      },
      {
        path: '/me/overtime',
        label: 'My overtime',
        icon: 'more_time',
        permissions: [],
        employeeOnly: true,
      },
      {
        path: '/me/leave',
        label: 'My leave',
        icon: 'event_available',
        permissions: [],
        employeeOnly: true,
      },
      {
        path: '/me/payslips',
        label: 'My payslips',
        icon: 'receipt_long',
        permissions: [],
        employeeOnly: true,
      },
      {
        path: '/me/benefits',
        label: 'My benefits',
        icon: 'card_giftcard',
        permissions: [],
        employeeOnly: true,
      },
      {
        path: '/me/training',
        label: 'My training',
        icon: 'school',
        permissions: [],
        employeeOnly: true,
      },
      {
        path: '/me/reviews',
        label: 'My reviews',
        icon: 'star_outline',
        permissions: [],
        employeeOnly: true,
      },
      { path: '/me/tasks', label: 'My tasks', icon: 'checklist', permissions: [] },
      {
        path: '/me/requests',
        label: 'My requests',
        icon: 'description',
        permissions: [],
        employeeOnly: true,
      },
      {
        path: '/me/documents',
        label: 'My documents',
        icon: 'folder_shared',
        permissions: [],
        employeeOnly: true,
      },
      { path: '/notifications', label: 'Notifications', icon: 'notifications', permissions: [] },
      { path: '/announcements', label: 'Announcements', icon: 'campaign', permissions: [] },
    ],
  },
  {
    label: 'Approvals',
    items: [
      {
        path: '/team',
        label: 'My team',
        icon: 'groups',
        permissions: [Permissions.TEAM_READ],
      },
      {
        path: '/decisions',
        label: 'Decisions',
        icon: 'inbox',
        permissions: [Permissions.TEAM_READ, Permissions.LEAVE_DECIDE_ALL],
      },
      { path: '/leave/approvals', label: 'Leave approvals', icon: 'rule', permissions: [] },
      { path: '/overtime', label: 'Overtime approvals', icon: 'more_time', permissions: [] },
      {
        path: '/promotions',
        label: 'Promotions',
        icon: 'trending_up',
        permissions: [Permissions.PROMOTION_REQUEST_ALL, Permissions.PROMOTION_REQUEST_DEPARTMENT],
      },
      {
        path: '/hr-requests',
        label: 'HR requests',
        icon: 'folder_open',
        permissions: [Permissions.HR_REQUEST_MANAGE],
      },
      {
        path: '/reminders',
        label: 'Reminders',
        icon: 'alarm',
        permissions: [Permissions.REMINDER_READ],
      },
    ],
  },
  {
    label: 'People',
    items: [
      {
        path: '/employees',
        label: 'Employees',
        icon: 'people',
        permissions: [Permissions.EMPLOYEE_READ_ALL],
      },
      {
        path: '/organization',
        label: 'Organization',
        icon: 'account_tree',
        permissions: [Permissions.ORGANIZATION_WRITE],
      },
      {
        path: '/organization/reporting-lines',
        label: 'Reporting lines',
        icon: 'supervisor_account',
        permissions: [Permissions.ORGANIZATION_WRITE],
      },
      {
        path: '/appointments',
        label: 'Appointments',
        icon: 'work_history',
        permissions: [Permissions.EMPLOYMENT_WRITE],
      },
      {
        path: '/contracts',
        label: 'Contracts',
        icon: 'assignment',
        permissions: [Permissions.CONTRACT_MANAGE],
      },
      {
        path: '/lecturer-qualifications',
        label: 'Lecturers',
        icon: 'history_edu',
        permissions: [Permissions.EMPLOYEE_READ_ALL],
      },
      {
        path: '/subjects',
        label: 'Subjects',
        icon: 'menu_book',
        permissions: [Permissions.EMPLOYEE_WRITE],
      },
      {
        path: '/lifecycle/checklists',
        label: 'Onboarding and exit',
        icon: 'fact_check',
        permissions: [Permissions.LIFECYCLE_MANAGE],
      },
      {
        path: '/lifecycle/departures',
        label: 'Departures',
        icon: 'logout',
        permissions: [Permissions.LIFECYCLE_MANAGE],
      },
      {
        path: '/lifecycle/equipment',
        label: 'Equipment',
        icon: 'devices',
        permissions: [Permissions.LIFECYCLE_MANAGE],
      },
    ],
  },
  {
    label: 'Time and leave',
    items: [
      {
        path: '/attendance',
        label: 'Attendance',
        icon: 'event_note',
        permissions: [Permissions.ATTENDANCE_READ_ALL, Permissions.ATTENDANCE_READ_TEAM],
      },
      {
        path: '/attendance/corrections',
        label: 'Attendance corrections',
        icon: 'edit_calendar',
        permissions: [Permissions.ATTENDANCE_CORRECT, Permissions.ATTENDANCE_READ_TEAM],
      },
      {
        path: '/work-schedules',
        label: 'Work schedules',
        icon: 'calendar_view_week',
        permissions: [Permissions.SCHEDULE_MANAGE],
      },
      {
        path: '/holidays',
        label: 'Holidays',
        icon: 'celebration',
        permissions: [Permissions.CALENDAR_MANAGE],
      },
      {
        path: '/leave/requests',
        label: 'Leave requests',
        icon: 'event_busy',
        permissions: [Permissions.LEAVE_READ_ALL, Permissions.LEAVE_READ_TEAM],
      },
      {
        path: '/leave/calendar',
        label: 'Leave calendar',
        icon: 'calendar_month',
        permissions: [Permissions.LEAVE_READ_ALL, Permissions.LEAVE_READ_TEAM],
      },
      {
        path: '/leave/balances',
        label: 'Leave balances',
        icon: 'balance',
        permissions: [Permissions.LEAVE_READ_ALL],
      },
      {
        path: '/leave/types',
        label: 'Leave types',
        icon: 'category',
        permissions: [Permissions.LEAVE_TYPE_MANAGE],
      },
    ],
  },
  {
    label: 'Pay',
    items: [
      {
        path: '/payroll',
        label: 'Payroll',
        icon: 'payments',
        permissions: [Permissions.PAYROLL_MANAGE],
      },
      {
        path: '/compensations',
        label: 'Compensation',
        icon: 'account_balance_wallet',
        permissions: [Permissions.COMPENSATION_MANAGE],
      },
      {
        path: '/promotions/salary-reviews',
        label: 'Salary reviews',
        icon: 'price_check',
        permissions: [Permissions.PROMOTION_SALARY_REVIEW],
      },
      {
        path: '/benefits',
        label: 'Benefits',
        icon: 'card_giftcard',
        permissions: [Permissions.BENEFIT_READ],
      },
    ],
  },
  {
    label: 'Hiring',
    items: [
      {
        path: '/recruitment/openings',
        label: 'Job openings',
        icon: 'work_outline',
        permissions: [Permissions.RECRUITMENT_MANAGE],
      },
      {
        path: '/recruitment/applicants',
        label: 'Applicants',
        icon: 'person_search',
        permissions: [Permissions.RECRUITMENT_MANAGE],
      },
      {
        path: '/recruitment/interviews',
        label: 'Interviews',
        icon: 'event',
        permissions: [Permissions.RECRUITMENT_MANAGE],
      },
    ],
  },
  {
    label: 'Growth',
    items: [
      { path: '/training', label: 'Training programs', icon: 'school', permissions: [] },
      {
        path: '/training/manage/participants',
        label: 'Training participants',
        icon: 'how_to_reg',
        permissions: [Permissions.TRAINING_MANAGE],
      },
      {
        path: '/performance/reviews',
        label: 'Reviews',
        icon: 'star_outline',
        permissions: [Permissions.PERFORMANCE_MANAGE, Permissions.PERFORMANCE_REVIEW_DEPARTMENT],
      },
      {
        path: '/performance/cycles',
        label: 'Review cycles',
        icon: 'autorenew',
        permissions: [Permissions.PERFORMANCE_MANAGE, Permissions.PERFORMANCE_REVIEW_DEPARTMENT],
      },
      {
        path: '/performance/plans',
        label: 'Improvement plans',
        icon: 'flag',
        permissions: [Permissions.PERFORMANCE_MANAGE, Permissions.PERFORMANCE_REVIEW_DEPARTMENT],
      },
    ],
  },
  {
    label: 'Reports',
    items: [
      {
        path: '/reports',
        label: 'Reports',
        icon: 'bar_chart',
        permissions: [
          Permissions.REPORT_HR,
          Permissions.REPORT_AGGREGATE,
          Permissions.REPORT_PAYROLL,
        ],
      },
    ],
  },
  {
    label: 'Administration',
    items: [
      {
        path: '/admin/users',
        label: 'User accounts',
        icon: 'manage_accounts',
        permissions: [Permissions.USER_MANAGE],
      },
      {
        path: '/admin/settings',
        label: 'Settings',
        icon: 'settings',
        permissions: [
          Permissions.SETTING_SYSTEM,
          Permissions.SETTING_HR,
          Permissions.SETTING_PAYROLL,
        ],
      },
      {
        path: '/admin/audit',
        label: 'Audit log',
        icon: 'policy',
        permissions: [Permissions.AUDIT_READ_BUSINESS, Permissions.AUDIT_READ_TECHNICAL],
      },
      {
        path: '/admin/integration',
        label: 'Integration',
        icon: 'sync_alt',
        permissions: [Permissions.INTEGRATION_READ],
      },
    ],
  },
];
