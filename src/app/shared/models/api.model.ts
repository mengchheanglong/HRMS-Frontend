/** Shared API shapes. Source: docs/api-conventions.md in HRMS-Backend. */
export interface ApiResponse<T> {
  data: T;
}

export interface PageMeta {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PagedResponse<T> {
  data: T[];
  meta: PageMeta;
}

export interface FieldError {
  field: string | null;
  code: string;
  message: string;
}

export interface ErrorBody {
  code: string;
  message: string;
  fieldErrors: FieldError[];
  requestId: string | null;
  timestamp: string | null;
}

export type CurrencyCode = 'USD' | 'KHR';

/** The amount is a decimal string. Never turn it into a number to calculate. */
export interface Money {
  amount: string;
  currency: CurrencyCode;
}

export interface Ref {
  id: string;
  name: string;
}

export interface EmployeeSummary {
  id: string;
  staffNo: string;
  fullName: string;
  departmentName: string | null;
  positionTitle: string | null;
}

export interface FileInfo {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface Decision {
  decidedBy: Ref;
  decidedAt: string;
  reason: string | null;
  /** Why an HR officer decided instead of the supervisor. */
  takeoverReason: string | null;
}

/** Every failed request arrives as this error. Decide by `code`, never by `message`. */
export class ApiError extends Error {
  readonly code: string;
  readonly fieldErrors: FieldError[];
  readonly requestId: string | null;

  constructor(
    readonly status: number,
    body: ErrorBody,
  ) {
    super(body.message);
    this.name = 'ApiError';
    this.code = body.code;
    this.fieldErrors = body.fieldErrors;
    this.requestId = body.requestId;
  }
}
