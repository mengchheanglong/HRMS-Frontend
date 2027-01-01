import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { FileDownloadService } from '../../../core/services/file-download.service';
import { ApiResponse, PagedResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import { ContractQuery, ContractRequest, ContractResponse, RenewalStatus } from '../models/contract.model';

@Injectable({ providedIn: 'root' })
export class ContractApi {
  private readonly http = inject(HttpClient);
  private readonly downloads = inject(FileDownloadService);

  list(query: ContractQuery): Observable<PagedResponse<ContractResponse>> {
    return this.http.get<PagedResponse<ContractResponse>>(`${API_URL}/contracts`, {
      params: toHttpParams(query),
    });
  }

  expiring(): Observable<ContractResponse[]> {
    return this.http
      .get<ApiResponse<ContractResponse[]>>(`${API_URL}/contracts/expiring`)
      .pipe(map((r) => r.data));
  }

  get(id: string): Observable<ContractResponse> {
    return this.http
      .get<ApiResponse<ContractResponse>>(`${API_URL}/contracts/${id}`)
      .pipe(map((r) => r.data));
  }

  create(req: ContractRequest): Observable<ContractResponse> {
    return this.http
      .post<ApiResponse<ContractResponse>>(`${API_URL}/contracts`, req)
      .pipe(map((r) => r.data));
  }

  update(id: string, req: ContractRequest): Observable<ContractResponse> {
    return this.http
      .put<ApiResponse<ContractResponse>>(`${API_URL}/contracts/${id}`, req)
      .pipe(map((r) => r.data));
  }

  confirm(id: string): Observable<ContractResponse> {
    return this.http
      .post<ApiResponse<ContractResponse>>(`${API_URL}/contracts/${id}/confirm`, {})
      .pipe(map((r) => r.data));
  }

  discard(id: string): Observable<ContractResponse> {
    return this.http
      .post<ApiResponse<ContractResponse>>(`${API_URL}/contracts/${id}/discard`, {})
      .pipe(map((r) => r.data));
  }

  updateRenewalStatus(id: string, renewalStatus: RenewalStatus, version: number): Observable<ContractResponse> {
    return this.http
      .put<ApiResponse<ContractResponse>>(`${API_URL}/contracts/${id}/renewal-status`, {
        renewalStatus,
        version,
      })
      .pipe(map((r) => r.data));
  }

  end(id: string, endedOn: string, reason: string): Observable<ContractResponse> {
    return this.http
      .post<ApiResponse<ContractResponse>>(`${API_URL}/contracts/${id}/end`, { endedOn, reason })
      .pipe(map((r) => r.data));
  }

  attachFile(id: string, file: File): Observable<ContractResponse> {
    const form = new FormData();
    form.append('file', file);
    return this.http
      .post<ApiResponse<ContractResponse>>(`${API_URL}/contracts/${id}/file`, form)
      .pipe(map((r) => r.data));
  }

  downloadFile(id: string, fallbackName: string): Observable<void> {
    return this.downloads.download(`${API_URL}/contracts/${id}/file`, fallbackName);
  }
}
