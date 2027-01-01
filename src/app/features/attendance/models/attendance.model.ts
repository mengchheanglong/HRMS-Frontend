import { Decision, EmployeeSummary, Ref } from '../../../shared/models/api.model';

export interface IntervalDto {
  start: string;
  end: string;
}

export interface PatternDayDto {
  dayOfWeek: number;
  intervals: IntervalDto[];
}

export interface WorkPatternResponse {
  id: string;
  name: string;
  weeklyMinutes: number;
  status: 'ACTIVE' | 'INACTIVE';
  assigned: boolean;
  days: PatternDayDto[];
  version: number;
}

export interface ScheduleAssignmentResponse {
  id: string;
  employeeId: string;
  workPattern: Ref;
  validFrom: string;
  validTo: string | null;
}

export interface CalendarEntryResponse {
  id: string;
  date: string;
  name: string;
  state: 'ACTIVE' | 'WITHDRAWN';
}

export interface ScheduleDayResponse {
  date: string;
  kind: 'WORKDAY' | 'NON_WORKING' | 'NOT_SCHEDULED';
  intervals: IntervalDto[];
  source: string | null;
  calendarName: string | null;
  exceptionReason: string | null;
}

export interface AttendanceEventDto {
  id: string;
  type: 'IN' | 'OUT';
  occurredAt: string;
}

export interface CorrectionResponse {
  id: string;
  employee: EmployeeSummary;
  workDate: string;
  kind: 'REQUEST' | 'DIRECT';
  oldIn: string | null;
  oldOut: string | null;
  newIn: string | null;
  newOut: string | null;
  noAttendance: boolean;
  reason: string;
  state: 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN';
  decision: Decision | null;
  canDecide: boolean;
  routedTo: 'SUPERVISOR' | 'HR';
  submittedAt: string;
}

export interface AttendanceDayResponse {
  employee: EmployeeSummary;
  workDate: string;
  schedule: ScheduleDayResponse;
  effectiveIn: string | null;
  effectiveOut: string | null;
  elapsedMinutes: number | null;
  deductedMinutes: number | null;
  workMinutes: number | null;
  status: string;
  flags: string[];
  pendingCorrection: boolean;
  events: AttendanceEventDto[] | null;
  corrections: CorrectionResponse[] | null;
}

export interface TodayResponse {
  day: AttendanceDayResponse;
  canCheckIn: boolean;
  canCheckOut: boolean;
  serverTime: string;
}

export interface OvertimeResponse {
  id: string;
  employee: EmployeeSummary;
  workDate: string;
  startTime: string;
  endTime: string;
  hours: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  approver: Ref | null;
  decision: Decision | null;
  canDecide: boolean;
}
