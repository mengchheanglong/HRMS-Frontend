import { Ref } from '../../../shared/models/api.model';

export interface SettingResponse {
  key: string;
  category: 'SYSTEM' | 'HR' | 'PAYROLL';
  valueType: 'TEXT' | 'INTEGER' | 'DECIMAL' | 'BOOLEAN';
  value: string;
  description: string;
  policyId: string | null;
  updatedAt: string;
  version: number;
}

export interface FieldChange {
  field: string;
  before: unknown;
  after: unknown;
}

export interface AuditEventResponse {
  id: string;
  occurredAt: string;
  actor: Ref | null;
  service: string | null;
  category: 'BUSINESS' | 'TECHNICAL';
  action: string;
  recordType: string;
  recordId: string;
  recordRevision: number | null;
  subjectEmployee: Ref | null;
  outcome: 'SUCCESS' | 'DENIED' | 'FAILED';
  reasonCategory: string | null;
  correlationId: string | null;
  changes: FieldChange[];
}

export type AuditQuery = {
  from?: string;
  to?: string;
  actorUserId?: string;
  action?: string;
  recordType?: string;
  recordId?: string;
  subjectEmployeeId?: string;
  correlationId?: string;
  page?: number;
  size?: number;
  sort?: string;
};
