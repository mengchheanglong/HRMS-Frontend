import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { ApiResponse, PagedResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  AuditEventResponse,
  AuditQuery,
  SettingResponse,
} from '../models/administration.model';

@Injectable({ providedIn: 'root' })
export class AdministrationApi {
  private readonly http = inject(HttpClient);

  listSettings(): Observable<SettingResponse[]> {
    return this.http
      .get<ApiResponse<SettingResponse[]>>(`${API_URL}/settings`)
      .pipe(map((r) => r.data));
  }

  updateSetting(key: string, value: string, version: number): Observable<SettingResponse> {
    return this.http
      .put<ApiResponse<SettingResponse>>(`${API_URL}/settings/${encodeURIComponent(key)}`, {
        value,
        version,
      })
      .pipe(map((r) => r.data));
  }

  searchAudit(query: AuditQuery): Observable<PagedResponse<AuditEventResponse>> {
    return this.http.get<PagedResponse<AuditEventResponse>>(`${API_URL}/audit-events`, {
      params: toHttpParams(query),
    });
  }

  getAudit(id: string): Observable<AuditEventResponse> {
    return this.http
      .get<ApiResponse<AuditEventResponse>>(`${API_URL}/audit-events/${id}`)
      .pipe(map((r) => r.data));
  }
}
