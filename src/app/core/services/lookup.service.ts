import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiResponse, EmployeeSummary, PagedResponse } from '../../shared/models/api.model';
import { toHttpParams } from '../../shared/utils/http-params';
import { API_URL } from '../config/api';

export interface Option {
  id: string;
  label: string;
}

/** Choices that the shared pickers need in several features. */
@Injectable({ providedIn: 'root' })
export class LookupService {
  private readonly http = inject(HttpClient);

  employees(q: string, departmentId?: string | null): Observable<EmployeeSummary[]> {
    return this.http
      .get<PagedResponse<EmployeeSummary>>(`${API_URL}/employees/lookup`, {
        params: toHttpParams({ q, departmentId, size: 10 }),
      })
      .pipe(map(({ data }) => data));
  }

  departments(): Observable<Option[]> {
    return this.http
      .get<ApiResponse<{ id: string; name: string }[]>>(`${API_URL}/departments`)
      .pipe(map(({ data }) => data.map(({ id, name }) => ({ id, label: name }))));
  }

  positions(departmentId: string): Observable<Option[]> {
    return this.http
      .get<ApiResponse<{ id: string; title: string }[]>>(`${API_URL}/positions`, {
        params: toHttpParams({ departmentId }),
      })
      .pipe(map(({ data }) => data.map(({ id, title }) => ({ id, label: title }))));
  }
}
