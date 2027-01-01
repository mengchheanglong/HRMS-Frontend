import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { FileDownloadService } from '../../../core/services/file-download.service';
import { ApiResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  DocumentCategory,
  DocumentListResponse,
  DocumentRequest,
  DocumentResponse,
  DocumentState,
  MyDocumentResponse,
  UpdateDocumentRequest,
} from '../models/document.model';

@Injectable({ providedIn: 'root' })
export class DocumentApi {
  private readonly http = inject(HttpClient);
  private readonly downloads = inject(FileDownloadService);

  listForEmployee(
    employeeId: string,
    filters: { category?: DocumentCategory | null; state?: DocumentState | null } = {},
  ): Observable<DocumentListResponse> {
    return this.http
      .get<ApiResponse<DocumentListResponse>>(`${API_URL}/employees/${employeeId}/documents`, {
        params: toHttpParams(filters),
      })
      .pipe(map((r) => r.data));
  }

  upload(employeeId: string, data: DocumentRequest, file: File): Observable<DocumentResponse> {
    const form = new FormData();
    form.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    form.append('file', file);
    return this.http
      .post<ApiResponse<DocumentResponse>>(`${API_URL}/employees/${employeeId}/documents`, form)
      .pipe(map((r) => r.data));
  }

  get(id: string): Observable<DocumentResponse> {
    return this.http
      .get<ApiResponse<DocumentResponse>>(`${API_URL}/documents/${id}`)
      .pipe(map((r) => r.data));
  }

  update(id: string, request: UpdateDocumentRequest): Observable<DocumentResponse> {
    return this.http
      .put<ApiResponse<DocumentResponse>>(`${API_URL}/documents/${id}`, request)
      .pipe(map((r) => r.data));
  }

  addVersion(id: string, file: File): Observable<DocumentResponse> {
    const form = new FormData();
    form.append('file', file);
    return this.http
      .post<ApiResponse<DocumentResponse>>(`${API_URL}/documents/${id}/versions`, form)
      .pipe(map((r) => r.data));
  }

  withdraw(id: string, reason: string): Observable<DocumentResponse> {
    return this.http
      .post<ApiResponse<DocumentResponse>>(`${API_URL}/documents/${id}/withdraw`, { reason })
      .pipe(map((r) => r.data));
  }

  downloadVersion(id: string, versionNumber: number, fallbackName: string): Observable<void> {
    return this.downloads.download(
      `${API_URL}/documents/${id}/versions/${versionNumber}/file`,
      fallbackName,
    );
  }

  listMine(): Observable<MyDocumentResponse[]> {
    return this.http
      .get<ApiResponse<MyDocumentResponse[]>>(`${API_URL}/me/documents`)
      .pipe(map((r) => r.data));
  }

  downloadMine(id: string, fallbackName: string): Observable<void> {
    return this.downloads.download(`${API_URL}/me/documents/${id}/file`, fallbackName);
  }
}
