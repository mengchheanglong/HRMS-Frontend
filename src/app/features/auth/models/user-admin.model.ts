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

export interface CreateUserRequest {
  username: string;
  email: string;
  employeeId: string | null;
  roles: string[];
}

export interface CreateUserResponse {
  user: UserResponse;
  temporaryPassword: string;
}

export interface UpdateUserRequest {
  username: string;
  email: string;
  employeeId: string | null;
  version: number;
}

export interface ResetPasswordResponse {
  user: UserResponse;
  temporaryPassword: string;
}

export interface RoleResponse {
  code: string;
  name: string;
  description: string;
  permissions: string[];
}

export type UserQuery = {
  q?: string;
  status?: string;
  role?: string;
  page?: number;
  size?: number;
  sort?: string;
};
