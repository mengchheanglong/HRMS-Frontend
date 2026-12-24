import { EmployeeSummary, FileInfo, Ref } from '../../../shared/models/api.model';

/** Shapes from docs/features/selfservice.md in HRMS-Backend. */

/** Never holds contract data, the internal note or documents that are hidden from the employee. */
export interface MyProfileResponse {
  id: string;
  staffNo: string;
  fullName: string;
  workEmail: string | null;
  status: string;
  statusEffectiveFrom: string;
  department: Ref | null;
  position: Ref | null;
  supervisor: Ref | null;
  /** The employee reads it. HR changes it after a profile correction request. */
  privateContact: string | null;
}

export interface ScheduleDay {
  date: string;
  kind: 'WORKDAY' | 'HOLIDAY' | 'OFF';
  start: string | null;
  end: string | null;
}

export interface MyScheduleResponse {
  days: ScheduleDay[];
}

export const HR_REQUEST_CATEGORIES = [
  'CONFIRMATION_LETTER',
  'PROFILE_CORRECTION',
  'OTHER_HR',
] as const;
export type HrRequestCategory = (typeof HR_REQUEST_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<HrRequestCategory, string> = {
  CONFIRMATION_LETTER: 'Confirmation letter',
  PROFILE_CORRECTION: 'Profile correction',
  OTHER_HR: 'Other HR matter',
};

export const HR_REQUEST_STATES = [
  'SUBMITTED',
  'IN_REVIEW',
  'COMPLETED',
  'REJECTED',
  'WITHDRAWN',
] as const;
export type HrRequestState = (typeof HR_REQUEST_STATES)[number];
/** States in which HR still has something to do. */
export const OPEN_STATES: readonly HrRequestState[] = ['SUBMITTED', 'IN_REVIEW'];

export interface CreateHrRequest {
  /** Made once per form, so that a repeated submission creates no second request. */
  requestKey: string;
  category: HrRequestCategory;
  subject: string;
  details: string;
}

export interface HrRequestResponse {
  id: string;
  employee: EmployeeSummary;
  category: HrRequestCategory;
  subject: string;
  details: string;
  state: HrRequestState;
  /** The user who reviews it. Null for the requester, who sees only the state. */
  assignedTo: Ref | null;
  responseText: string | null;
  file: FileInfo | null;
  /** Why it was rejected. */
  decisionReason: string | null;
  createdAt: string;
  reviewStartedAt: string | null;
  closedAt: string | null;
}

export interface HrRequestQuery {
  page: number;
  size: number;
  sort?: string;
  state: readonly string[];
  category?: string | null;
  departmentId?: string | null;
  employeeId?: string | null;
}

/** The fields that Home shows from other modules' `/me` endpoints. */
export interface HomeAnnouncement {
  id: string;
  title: string;
  publishedAt: string;
}

export interface HomeLeaveBalance {
  id: string;
  leaveType: Ref;
  availableDays: string;
}

export interface HomeTask {
  id: string;
  title: string;
  dueDate: string;
  overdue: boolean;
}
