import { ADMINISTRATION_MOCKS } from '../app/features/administration/mocks';
import { ATTENDANCE_MOCKS } from '../app/features/attendance/mocks';
import { AUTH_MOCKS } from '../app/features/auth/mocks';
import { CONTRACT_MOCKS } from '../app/features/contract/mocks';
import { DOCUMENT_MOCKS } from '../app/features/document/mocks';
import { EMPLOYEE_MOCKS } from '../app/features/employee/mocks';
import { EMPLOYMENT_MOCKS } from '../app/features/employment/mocks';
import { INTEGRATION_MOCKS } from '../app/features/integration/mocks';
import { LEAVE_MOCKS } from '../app/features/leave/mocks';
import { LIFECYCLE_MOCKS } from '../app/features/lifecycle/mocks';
import { NOTIFICATION_MOCKS } from '../app/features/notification/mocks';
import { ORGANIZATION_MOCKS } from '../app/features/organization/mocks';
import { REPORT_MOCKS } from '../app/features/report/mocks';
import { SELFSERVICE_MOCKS } from '../app/features/selfservice/mocks';

/** Imported only by environment.development.ts, so production builds do not contain mocks. */
export const FEATURE_MOCKS = [
  ...ADMINISTRATION_MOCKS,
  ...ATTENDANCE_MOCKS,
  ...AUTH_MOCKS,
  ...CONTRACT_MOCKS,
  ...DOCUMENT_MOCKS,
  ...EMPLOYEE_MOCKS,
  ...EMPLOYMENT_MOCKS,
  ...INTEGRATION_MOCKS,
  ...LEAVE_MOCKS,
  ...LIFECYCLE_MOCKS,
  ...NOTIFICATION_MOCKS,
  ...ORGANIZATION_MOCKS,
  ...REPORT_MOCKS,
  ...SELFSERVICE_MOCKS,
];
