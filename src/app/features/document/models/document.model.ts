import { FileInfo } from '../../../shared/models/api.model';

export type DocumentCategory =
  | 'QUALIFICATION'
  | 'CERTIFICATE'
  | 'EMPLOYMENT'
  | 'CONTRACT'
  | 'HR_RESPONSE';

export type Classification = 'STANDARD' | 'RESTRICTED';
export type DocumentState = 'AVAILABLE' | 'WITHDRAWN';

export interface DocumentRequest {
  title: string;
  category: DocumentCategory;
  classification: Classification;
  employeeVisible: boolean;
}

export interface UpdateDocumentRequest extends DocumentRequest {
  reason: string | null;
  version: number;
}

export interface DocumentVersionResponse {
  number: number;
  file: FileInfo;
  uploadedBy: string | null;
  uploadedAt: string;
}

export interface DocumentResponse {
  id: string;
  employeeId: string;
  title: string;
  category: DocumentCategory;
  classification: Classification;
  employeeVisible: boolean;
  state: DocumentState;
  withdrawReason: string | null;
  current: FileInfo | null;
  versions: DocumentVersionResponse[];
  version: number;
}

export interface DocumentListResponse {
  documents: DocumentResponse[];
  restrictedNotShown: boolean;
}

export interface MyDocumentResponse {
  id: string;
  title: string;
  category: DocumentCategory;
  file: FileInfo;
}

export const DOCUMENT_CATEGORIES: readonly DocumentCategory[] = [
  'QUALIFICATION',
  'CERTIFICATE',
  'EMPLOYMENT',
  'HR_RESPONSE',
];
