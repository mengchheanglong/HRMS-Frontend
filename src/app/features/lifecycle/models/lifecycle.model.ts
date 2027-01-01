import { EmployeeSummary, Ref } from '../../../shared/models/api.model';

export type ChecklistType = 'ONBOARDING' | 'OFFBOARDING';
export type TaskStatus = 'PENDING' | 'COMPLETED' | 'WAIVED';
export type DepartureType = 'RESIGNATION' | 'TERMINATION' | 'CONTRACT_END';

export interface TemplateItemResponse {
  id: string;
  position: number;
  title: string;
  category: string;
  defaultAssignee: string;
  dueOffsetDays: number;
}

export interface ChecklistTemplateResponse {
  id: string;
  name: string;
  type: ChecklistType;
  isDefault: boolean;
  active: boolean;
  items: TemplateItemResponse[];
  version: number;
}

export interface TaskResponse {
  id: string;
  checklistId: string;
  employee: EmployeeSummary;
  title: string;
  category: string;
  assignee: Ref | null;
  dueDate: string;
  status: TaskStatus;
  overdue: boolean;
  completedBy: Ref | null;
  completedAt: string | null;
  waiveReason: string | null;
  note: string | null;
  version: number;
}

export interface ChecklistResponse {
  id: string;
  employee: EmployeeSummary;
  type: ChecklistType;
  startDate: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  progress: { total: number; completed: number; waived: number; overdue: number };
  tasks: TaskResponse[];
}

export interface DepartureResponse {
  id: string;
  employee: EmployeeSummary;
  departureDate: string;
  type: DepartureType;
  reason: string;
  status: 'PLANNED' | 'COMPLETED' | 'CANCELLED';
  clearanceStatus: 'PENDING' | 'CLEARED';
  clearedBy: Ref | null;
  clearedAt: string | null;
  accessEndedAt: string | null;
  checklist: ChecklistResponse | null;
  equipmentOutstanding: number;
  version: number;
}

export interface EquipmentResponse {
  id: string;
  employee: EmployeeSummary;
  itemName: string;
  serialNo: string | null;
  issuedOn: string;
  returnedOn: string | null;
  returnCondition: string | null;
  note: string | null;
}
