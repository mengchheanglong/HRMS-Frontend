import { EmployeeSummary } from '../../../shared/models/api.model';

export interface DepartmentResponse {
  id: string;
  externalId: string;
  code: string;
  name: string;
  parentId: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  revision: number;
  version: number;
}

export interface OrganizationTreeNode extends DepartmentResponse {
  employeeCount: number;
  children: OrganizationTreeNode[];
}

export interface DepartmentUsageResponse {
  activeChildUnits: number;
  currentAppointments: number;
  canDeactivate: boolean;
}

export interface PositionResponse {
  id: string;
  code: string;
  title: string;
  status: 'ACTIVE' | 'INACTIVE';
  version: number;
}

export interface ReportingLineResponse {
  id: string;
  employee: EmployeeSummary;
  supervisor: EmployeeSummary;
  supervisorEligible: boolean;
  startedOn: string;
  endedOn: string | null;
  reason: string | null;
  movedItems: number | null;
}
