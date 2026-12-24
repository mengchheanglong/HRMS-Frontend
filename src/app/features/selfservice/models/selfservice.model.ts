import { Decision, EmployeeSummary, FileInfo, Ref } from '../../../shared/models/api.model';

/** Shapes from docs/features/selfservice.md in HRMS-Backend. */

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
}

export interface MyContact {
  personalEmail: string | null;
  phone: string;
  address: string | null;
  emergencyContacts: EmergencyContact[];
  version: number;
}

export type UpdateMyContactRequest = MyContact;

export interface MyProfileResponse {
  id: string;
  staffNo: string;
  fullName: string;
  khmerName: string | null;
  workEmail: string | null;
  hireDate: string;
  employmentType: string;
  status: string;
  department: Ref | null;
  position: Ref | null;
  approver: Ref | null;
  contact: MyContact;
}

export interface MyContractResponse {
  contractNo: string;
  type: string;
  startDate: string;
  endDate: string | null;
  status: string;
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

export const DOCUMENT_REQUEST_TYPES = [
  'EMPLOYMENT_CERTIFICATE',
  'SALARY_CERTIFICATE',
  'EXPERIENCE_LETTER',
  'CONTRACT_COPY',
  'OTHER',
] as const;
export type DocumentRequestType = (typeof DOCUMENT_REQUEST_TYPES)[number];

export const DOCUMENT_REQUEST_STATUSES = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'FULFILLED',
  'CANCELLED',
] as const;
export type DocumentRequestStatus = (typeof DOCUMENT_REQUEST_STATUSES)[number];

export interface CreateDocumentRequest {
  type: DocumentRequestType;
  otherTypeText: string | null;
  reason: string;
}

export interface DocumentRequestResponse {
  id: string;
  employee: EmployeeSummary;
  type: DocumentRequestType;
  otherTypeText: string | null;
  reason: string;
  status: DocumentRequestStatus;
  decision: Decision | null;
  fulfilledAt: string | null;
  file: FileInfo | null;
  createdAt: string;
}

export interface DocumentRequestQuery {
  page: number;
  size: number;
  sort?: string;
  status: readonly string[];
  type?: string | null;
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
