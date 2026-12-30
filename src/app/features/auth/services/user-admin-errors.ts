import { ApiError } from '../../../shared/models/api.model';

export function userAdminError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Something went wrong. Try again.';
  }
  switch (error.code) {
    case 'LAST_OPERATOR':
      return 'At least one active technical operator is required.';
    case 'SELF_ACTION_FORBIDDEN':
      return 'You cannot deactivate your own account or change your own roles or employee link.';
    case 'STALE_VERSION':
      return 'Someone else changed this account. Reload it before saving.';
    case 'INVALID_STATE':
      return 'This account was already updated.';
    case 'EMPLOYEE_ALREADY_LINKED':
      return 'This employee is already linked to another account.';
    case 'ACCESS_DENIED':
      return 'You do not have permission to do this.';
    case 'NOT_FOUND':
      return 'This account could not be found.';
    default:
      return error.requestId ? `${error.message} Request ID ${error.requestId}.` : error.message;
  }
}
