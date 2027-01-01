import { EmployeeSummary, Ref } from '../../../shared/models/api.model';

export type AppointmentState = 'PLANNED' | 'CURRENT' | 'ENDED' | 'CANCELLED';
export type AppointmentType = 'FULL_TIME' | 'PART_TIME' | 'TEMPORARY';
export type EmployeeStatus = 'ACTIVE' | 'INACTIVE' | 'SEPARATED';

export interface AppointmentResponse {
  id: string;
  employee: EmployeeSummary;
  appointmentType: AppointmentType;
  position: Ref;
  department: Ref | null;
  startDate: string;
  endDate: string | null;
  probationEndDate: string | null;
  state: AppointmentState;
  reason: string | null;
  version: number;
}

export interface StatusChangePreview {
  from: EmployeeStatus;
  to: EmployeeStatus;
  accessEnds: boolean;
  openMatters: { kind: string; date: string | null; linkPath: string }[];
}

export type AppointmentQuery = {
  employeeId?: string;
  departmentId?: string;
  positionId?: string;
  state?: string;
  page?: number;
  size?: number;
  sort?: string;
};
