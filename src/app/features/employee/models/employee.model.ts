import { Ref } from '../../../shared/models/api.model';

export type RecordState = 'DRAFT' | 'REGISTERED' | 'DISCARDED';
export type EmployeeStatus = 'ACTIVE' | 'INACTIVE' | 'SEPARATED';

export interface EmployeeResponse {
  id: string;
  externalId: string;
  staffNo: string;
  fullName: string;
  workEmail: string | null;
  recordState: RecordState;
  status: EmployeeStatus | null;
  statusEffectiveFrom: string | null;
  department: Ref | null;
  position: Ref | null;
  supervisor: Ref | null;
  academicScheduling: boolean;
  hasAccount: boolean;
  privateProfileAccess: 'ALLOWED' | 'RESTRICTED';
  revision: number;
  version: number;
}

export interface PrivateProfileDto {
  privateContact: string | null;
  internalNote: string | null;
  version: number | null;
}

export interface HistoryEntry {
  date: string;
  kind: 'FIELD' | 'APPOINTMENT' | 'STATUS' | 'REPORTING_LINE';
  field: string;
  before: string | null;
  after: string | null;
  actor: Ref | null;
  reason: string | null;
  recordedAt: string;
}

export interface DuplicateCheckResponse {
  numberTaken: boolean;
  matches: { staffNo: string; fullName: string; status: EmployeeStatus | null }[];
}

export type EmployeeQuery = {
  q?: string;
  departmentId?: string;
  status?: string;
  recordState?: string;
  page?: number;
  size?: number;
  sort?: string;
};
