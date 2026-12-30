import { EmployeeSummary } from '../../../shared/models/api.model';

export type UserStatus = 'ACTIVE' | 'DEACTIVATED';

export interface UserResponse {
  id: string;
  externalId: string;
  username: string;
  email: string;
  employee: EmployeeSummary | null;
  roles: string[];
  status: UserStatus;
  lockedUntil: string | null;
  lastLoginAt: string | null;
  version: number;
}

export interface RoleResponse {
  code: string;
  name: string;
  description: string;
  permissions: string[];
}

interface UserProfile {
  username: string;
  email: string;
  employeeId: string | null;
}

export interface CreateUserRequest extends UserProfile {
  roles: string[];
}

export interface UpdateUserRequest extends UserProfile {
  version: number;
}

export interface UpdateRolesRequest {
  roles: string[];
}

export interface TemporaryPasswordResponse {
  user: UserResponse;
  temporaryPassword: string;
}

export interface UserQuery {
  page: number;
  size: number;
  sort: string;
  q?: string;
  status?: string;
  role?: string;
}
