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
  /** The employee's name, or the username of an account without an employee. */
  displayName: string;
  employee: EmployeeSummary | null;
  roles: string[];
  permissions: string[];
  /** False when the linked employee is not active. Then only the own account can be read. */
  employmentActive: boolean;
  mustChangePassword: boolean;
}
