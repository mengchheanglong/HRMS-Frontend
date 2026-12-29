import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { ApiResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  AttendanceQuery,
  AttendanceReportResponse,
  AttentionItemResponse,
  DashboardResponse,
  HeadcountQuery,
  HeadcountReportResponse,
  LeaveQuery,
  LeaveReportResponse,
} from '../models/report.model';

@Injectable({ providedIn: 'root' })
export class ReportApi {
  private readonly http = inject(HttpClient);

  headcount(query: HeadcountQuery = {}): Observable<HeadcountReportResponse> {
    return this.http
      .get<ApiResponse<HeadcountReportResponse>>(`${API_URL}/reports/headcount`, {
        params: toHttpParams(query),
      })
      .pipe(map((r) => r.data));
  }

  attendance(query: AttendanceQuery): Observable<AttendanceReportResponse> {
    return this.http
      .get<ApiResponse<AttendanceReportResponse>>(`${API_URL}/reports/attendance`, {
        params: toHttpParams(query),
      })
      .pipe(map((r) => r.data));
  }

  leave(query: LeaveQuery): Observable<LeaveReportResponse> {
    return this.http
      .get<ApiResponse<LeaveReportResponse>>(`${API_URL}/reports/leave`, {
        params: toHttpParams(query),
      })
      .pipe(map((r) => r.data));
  }

  dashboard(): Observable<DashboardResponse> {
    return this.http
      .get<ApiResponse<DashboardResponse>>(`${API_URL}/reports/dashboard`)
      .pipe(map((r) => r.data));
  }

  attention(kind?: string): Observable<AttentionItemResponse[]> {
    return this.http
      .get<ApiResponse<AttentionItemResponse[]>>(`${API_URL}/reports/attention`, {
        params: toHttpParams(kind ? { kind } : {}),
      })
      .pipe(map((r) => r.data));
  }
}
