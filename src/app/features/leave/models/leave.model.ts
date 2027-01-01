import { Decision, EmployeeSummary, Ref } from '../../../shared/models/api.model';

export type DayPart = 'FULL' | 'FIRST_HALF' | 'SECOND_HALF';
export type LeaveState = 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN' | 'CANCELLED';

export interface LeaveTypeResponse {
  id: string;
  code: string;
  name: string;
  balanceTracked: boolean;
  confidential: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  inUse: boolean;
  version: number;
}

export interface LeaveBalanceResponse {
  id: string;
  employee: EmployeeSummary;
  leaveType: Ref;
  year: number;
  availableDays: string;
  requested: string;
  used: string;
  opening: string;
  adjusted: string;
}

export interface LedgerEntryResponse {
  id: string;
  kind: 'OPENING' | 'ADJUSTMENT' | 'DEBIT' | 'REVERSAL';
  quantity: string;
  leaveRequestId: string | null;
  actor: Ref | null;
  reason: string;
  createdAt: string;
}

export interface LeavePreviewResponse {
  quantity: string;
  days: { date: string; kind: string; quantity: string }[];
  balance: string | null;
  balanceAfter: string | null;
  problems: string[];
}

export interface CancellationResponse {
  id: string;
  leaveRequestId: string;
  employee: EmployeeSummary;
  startDate: string;
  endDate: string;
  quantity: string;
  direct: boolean;
  reason: string;
  state: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  decision: Decision | null;
  canDecide: boolean;
  routedTo: 'SUPERVISOR' | 'HR';
  createdAt: string;
}

export interface LeaveRequestResponse {
  id: string;
  employee: EmployeeSummary;
  leaveType: Ref | null;
  confidential: boolean;
  startDate: string;
  endDate: string;
  dayPart: DayPart;
  quantity: string;
  approverNote: string | null;
  privateReason: string | null;
  state: LeaveState;
  decision: Decision | null;
  cancellation: CancellationResponse | null;
  submittedAt: string;
  routedTo: 'SUPERVISOR' | 'HR';
  routeReason: string;
  canDecide: boolean;
  canWithdraw: boolean;
  canRequestCancellation: boolean;
  currentQuantity: string | null;
  balanceSufficient: boolean | null;
  teamLeave: { employeeName: string; startDate: string; endDate: string }[] | null;
  version: number;
}

export interface LeaveCalendarItem {
  requestId: string;
  employee: EmployeeSummary;
  startDate: string;
  endDate: string;
  dayPart: DayPart;
  status: LeaveState;
}
