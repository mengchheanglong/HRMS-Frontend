import { EmployeeSummary, Ref } from '../../../shared/models/api.model';

export interface HeadcountRow {
  department: Ref | null;
  groupLabel: string;
  active: number;
  inactive: number | null;
  separated: number | null;
  total: number | null;
}

export interface HeadcountTotals {
  active: number | null;
  activeLabel: string;
  inactive: number | null;
  separated: number | null;
  total: number | null;
  suppressed: boolean;
}

export interface HeadcountReportResponse {
  filters: Record<string, unknown>;
  generatedAt: string;
  label: string;
  rows: HeadcountRow[];
  totals: HeadcountTotals;
}

export interface AttendanceRow {
  employee: EmployeeSummary | null;
  department: Ref | null;
  groupLabel: string;
  scheduledDays: number;
  complete: number;
  missingCheckOut: number;
  noRecord: number;
  onLeave: number;
  unscheduled: number;
  lateDays: number;
  correctedDays: number;
  workMinutes: number;
}

export interface AttendanceTotals {
  scheduledDays: number | null;
  complete: number | null;
  missingCheckOut: number | null;
  noRecord: number | null;
  onLeave: number | null;
  unscheduled: number | null;
  lateDays: number | null;
  correctedDays: number | null;
  workMinutes: number | null;
  suppressed: boolean;
  suppressedLabel: string | null;
}

export interface AttendanceReportResponse {
  filters: Record<string, unknown>;
  generatedAt: string;
  label: string;
  rows: AttendanceRow[];
  totals: AttendanceTotals;
}

export interface LeaveRow {
  employee: EmployeeSummary | null;
  department: Ref | null;
  groupLabel: string;
  leaveType: string | null;
  used: string;
  cancelledRequests: number;
}

export interface LeaveTotals {
  used: string | null;
  cancelledRequests: number | null;
  suppressed: boolean;
  suppressedLabel: string | null;
}

export interface LeaveReportResponse {
  filters: Record<string, unknown>;
  generatedAt: string;
  label: string;
  rows: LeaveRow[];
  totals: LeaveTotals;
}

export interface DashboardCount {
  kind: string;
  count: number;
  linkPath: string;
}

export interface DashboardResponse {
  counts: DashboardCount[];
}

export interface AttentionItemResponse {
  kind: string;
  employee: EmployeeSummary | null;
  date: string | null;
  daysLeft: number | null;
  linkPath: string;
}

export type HeadcountQuery = {
  departmentId?: string;
  status?: string;
};

export type AttendanceQuery = {
  from: string;
  to: string;
  departmentId?: string;
  employeeId?: string;
};

export type LeaveQuery = {
  year: number;
  departmentId?: string;
  leaveTypeId?: string;
};
