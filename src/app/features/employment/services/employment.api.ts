import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { ApiResponse, PagedResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  AppointmentQuery,
  AppointmentResponse,
  EmployeeStatus,
  StatusChangePreview,
} from '../models/employment.model';

@Injectable({ providedIn: 'root' })
export class EmploymentApi {
  private readonly http = inject(HttpClient);

  list(query: AppointmentQuery): Observable<PagedResponse<AppointmentResponse>> {
    return this.http.get<PagedResponse<AppointmentResponse>>(`${API_URL}/appointments`, {
      params: toHttpParams(query),
    });
  }

  get(id: string): Observable<AppointmentResponse> {
    return this.http
      .get<ApiResponse<AppointmentResponse>>(`${API_URL}/appointments/${id}`)
      .pipe(map((r) => r.data));
  }

  create(req: {
    employeeId: string;
    appointmentType: string;
    positionId: string;
    departmentId: string | null;
    startDate: string;
    endDate: string | null;
    probationEndDate: string | null;
    reason: string | null;
  }): Observable<AppointmentResponse> {
    return this.http
      .post<ApiResponse<AppointmentResponse>>(`${API_URL}/appointments`, req)
      .pipe(map((r) => r.data));
  }

  apply(id: string): Observable<AppointmentResponse> {
    return this.http
      .post<ApiResponse<AppointmentResponse>>(`${API_URL}/appointments/${id}/apply`, {})
      .pipe(map((r) => r.data));
  }

  cancel(id: string, reason: string): Observable<AppointmentResponse> {
    return this.http
      .post<ApiResponse<AppointmentResponse>>(`${API_URL}/appointments/${id}/cancel`, { reason })
      .pipe(map((r) => r.data));
  }

  previewStatus(employeeId: string, status: EmployeeStatus): Observable<StatusChangePreview> {
    return this.http
      .get<ApiResponse<StatusChangePreview>>(
        `${API_URL}/employees/${employeeId}/status-changes/preview`,
        { params: toHttpParams({ status }) },
      )
      .pipe(map((r) => r.data));
  }

  applyStatus(
    employeeId: string,
    req: {
      status: EmployeeStatus;
      effectiveDate: string;
      reason: string;
      appointmentId: string | null;
      version: number;
    },
  ): Observable<{ employeeId: string; status: EmployeeStatus; effectiveDate: string; revision: number }> {
    return this.http
      .post<
        ApiResponse<{ employeeId: string; status: EmployeeStatus; effectiveDate: string; revision: number }>
      >(`${API_URL}/employees/${employeeId}/status-changes`, req)
      .pipe(map((r) => r.data));
  }
}
