import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { ApiResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  DepartmentResponse,
  DepartmentUsageResponse,
  OrganizationTreeNode,
  PositionResponse,
  ReportingLineResponse,
} from '../models/organization.model';

@Injectable({ providedIn: 'root' })
export class OrganizationApi {
  private readonly http = inject(HttpClient);

  listDepartments(status?: string, q?: string): Observable<DepartmentResponse[]> {
    return this.http
      .get<ApiResponse<DepartmentResponse[]>>(`${API_URL}/departments`, {
        params: toHttpParams({ status, q }),
      })
      .pipe(map((r) => r.data));
  }

  tree(): Observable<OrganizationTreeNode[]> {
    return this.http
      .get<ApiResponse<OrganizationTreeNode[]>>(`${API_URL}/organization-tree`)
      .pipe(map((r) => r.data));
  }

  createDepartment(req: { code: string; name: string; parentId: string | null }): Observable<DepartmentResponse> {
    return this.http
      .post<ApiResponse<DepartmentResponse>>(`${API_URL}/departments`, req)
      .pipe(map((r) => r.data));
  }

  updateDepartment(
    id: string,
    req: { code: string; name: string; parentId: string | null; version: number },
  ): Observable<DepartmentResponse> {
    return this.http
      .put<ApiResponse<DepartmentResponse>>(`${API_URL}/departments/${id}`, req)
      .pipe(map((r) => r.data));
  }

  departmentUsage(id: string): Observable<DepartmentUsageResponse> {
    return this.http
      .get<ApiResponse<DepartmentUsageResponse>>(`${API_URL}/departments/${id}/usage`)
      .pipe(map((r) => r.data));
  }

  deactivateDepartment(id: string): Observable<DepartmentResponse> {
    return this.http
      .post<ApiResponse<DepartmentResponse>>(`${API_URL}/departments/${id}/deactivate`, {})
      .pipe(map((r) => r.data));
  }

  activateDepartment(id: string): Observable<DepartmentResponse> {
    return this.http
      .post<ApiResponse<DepartmentResponse>>(`${API_URL}/departments/${id}/activate`, {})
      .pipe(map((r) => r.data));
  }

  listPositions(status?: string, q?: string): Observable<PositionResponse[]> {
    return this.http
      .get<ApiResponse<PositionResponse[]>>(`${API_URL}/positions`, {
        params: toHttpParams({ status, q }),
      })
      .pipe(map((r) => r.data));
  }

  createPosition(req: { code: string; title: string }): Observable<PositionResponse> {
    return this.http
      .post<ApiResponse<PositionResponse>>(`${API_URL}/positions`, req)
      .pipe(map((r) => r.data));
  }

  updatePosition(id: string, req: { code: string; title: string; version: number }): Observable<PositionResponse> {
    return this.http
      .put<ApiResponse<PositionResponse>>(`${API_URL}/positions/${id}`, req)
      .pipe(map((r) => r.data));
  }

  deactivatePosition(id: string): Observable<PositionResponse> {
    return this.http
      .post<ApiResponse<PositionResponse>>(`${API_URL}/positions/${id}/deactivate`, {})
      .pipe(map((r) => r.data));
  }

  activatePosition(id: string): Observable<PositionResponse> {
    return this.http
      .post<ApiResponse<PositionResponse>>(`${API_URL}/positions/${id}/activate`, {})
      .pipe(map((r) => r.data));
  }

  listReportingLines(employeeId?: string, includeEnded = false): Observable<ReportingLineResponse[]> {
    return this.http
      .get<ApiResponse<ReportingLineResponse[]>>(`${API_URL}/reporting-lines`, {
        params: toHttpParams({ employeeId, includeEnded }),
      })
      .pipe(map((r) => r.data));
  }

  assignReportingLine(req: {
    employeeId: string;
    supervisorEmployeeId: string;
    startedOn: string;
    reason: string;
  }): Observable<ReportingLineResponse> {
    return this.http
      .post<ApiResponse<ReportingLineResponse>>(`${API_URL}/reporting-lines`, req)
      .pipe(map((r) => r.data));
  }

  endReportingLine(id: string, req: { endedOn: string; reason: string }): Observable<ReportingLineResponse> {
    return this.http
      .post<ApiResponse<ReportingLineResponse>>(`${API_URL}/reporting-lines/${id}/end`, req)
      .pipe(map((r) => r.data));
  }
}
