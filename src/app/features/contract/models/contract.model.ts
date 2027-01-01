import { EmployeeSummary, FileInfo, Ref } from '../../../shared/models/api.model';

export type ContractState = 'DRAFT' | 'CURRENT' | 'SUPERSEDED' | 'ENDED' | 'DISCARDED';
export type RenewalStatus = 'NOT_STARTED' | 'IN_REVIEW' | 'RENEWED' | 'NOT_RENEWED';

export interface ContractRequest {
  employeeId: string;
  appointmentId: string;
  contractType: string;
  startDate: string;
  endDate: string | null;
  previousContractId: string | null;
  correctionReason: string | null;
  version: number | null;
}

export interface ContractResponse {
  id: string;
  employee: EmployeeSummary;
  appointment: Ref;
  contractType: string;
  startDate: string;
  endDate: string | null;
  state: ContractState;
  renewalStatus: RenewalStatus;
  expired: boolean;
  daysLeft: number | null;
  previousContractId: string | null;
  nextContractId: string | null;
  filePresent: boolean;
  file: FileInfo | null;
  version: number;
}

export type ContractQuery = {
  employeeId?: string | null;
  state?: ContractState | null;
  renewalStatus?: RenewalStatus | null;
  endsBefore?: string | null;
  page?: number;
  size?: number;
  sort?: string | null;
};
