import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { ApiResponse, PagedResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  DuplicateCheckResponse,
  EmployeeQuery,
  EmployeeResponse,
  HistoryEntry,
  PrivateProfileDto,
} from '../models/employee.model';

@Injectable({ providedIn: 'root' })
export class EmployeeApi {
  private readonly http = inject(HttpClient);

  list(query: EmployeeQuery): Observable<PagedResponse<EmployeeResponse>> {
    return this.http.get<PagedResponse<EmployeeResponse>>(`${API_URL}/employees`, {
      params: toHttpParams(query),
    });
  }

  get(id: string): Observable<EmployeeResponse> {
    return this.http
      .get<ApiResponse<EmployeeResponse>>(`${API_URL}/employees/${id}`)
      .pipe(map((r) => r.data));
  }

  duplicateCheck(req: {
    staffNo?: string;
    fullName?: string;
    workEmail?: string | null;
  }): Observable<DuplicateCheckResponse> {
    return this.http
      .post<ApiResponse<DuplicateCheckResponse>>(`${API_URL}/employees/duplicate-check`, req)
      .pipe(map((r) => r.data));
  }

  create(req: {
    staffNo: string;
    fullName: string;
    workEmail: string | null;
    duplicateReason: string | null;
  }): Observable<EmployeeResponse> {
    return this.http
      .post<ApiResponse<EmployeeResponse>>(`${API_URL}/employees`, req)
      .pipe(map((r) => r.data));
  }

  update(
    id: string,
    req: {
      fullName: string;
      workEmail: string | null;
      staffNo: string | null;
      academicScheduling: boolean;
      duplicateReason: string | null;
      version: number;
    },
  ): Observable<EmployeeResponse> {
    return this.http
      .put<ApiResponse<EmployeeResponse>>(`${API_URL}/employees/${id}`, req)
      .pipe(map((r) => r.data));
  }

  discard(id: string, reason: string): Observable<EmployeeResponse> {
    return this.http
      .post<ApiResponse<EmployeeResponse>>(`${API_URL}/employees/${id}/discard`, { reason })
      .pipe(map((r) => r.data));
  }

  getPrivateProfile(id: string): Observable<PrivateProfileDto> {
    return this.http
      .get<ApiResponse<PrivateProfileDto>>(`${API_URL}/employees/${id}/private-profile`)
      .pipe(map((r) => r.data));
  }

  updatePrivateProfile(id: string, req: PrivateProfileDto): Observable<PrivateProfileDto> {
    return this.http
      .put<ApiResponse<PrivateProfileDto>>(`${API_URL}/employees/${id}/private-profile`, req)
      .pipe(map((r) => r.data));
  }

  history(id: string): Observable<HistoryEntry[]> {
    return this.http
      .get<ApiResponse<HistoryEntry[]>>(`${API_URL}/employees/${id}/history`)
      .pipe(map((r) => r.data));
  }
}
