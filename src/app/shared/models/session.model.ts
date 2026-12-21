import { EmployeeSummary } from './api.model';

export interface TokenResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  mustChangePassword: boolean;
}

export interface CurrentUserResponse {
  id: string;
  username: string;
  email: string;
  employee: EmployeeSummary | null;
  roles: string[];
  permissions: string[];
  managedDepartmentIds: string[];
  mustChangePassword: boolean;
}
