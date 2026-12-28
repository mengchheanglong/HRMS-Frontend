import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { ApiResponse, PagedResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  AccessLogQuery,
  IntegrationAccessLogResponse,
  IntegrationStatusResponse,
} from '../models/integration.model';

@Injectable({ providedIn: 'root' })
export class IntegrationApi {
  private readonly http = inject(HttpClient);

  status(): Observable<IntegrationStatusResponse> {
    return this.http
      .get<ApiResponse<IntegrationStatusResponse>>(`${API_URL}/integration/status`)
      .pipe(map((response) => response.data));
  }

  accessLog(query: AccessLogQuery): Observable<PagedResponse<IntegrationAccessLogResponse>> {
    return this.http.get<PagedResponse<IntegrationAccessLogResponse>>(
      `${API_URL}/integration/access-log`,
      { params: toHttpParams(query) },
    );
  }
}
