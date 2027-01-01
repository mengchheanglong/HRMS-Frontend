import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { ApiResponse, PagedResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  CreateUserRequest,
  CreateUserResponse,
  ResetPasswordResponse,
  RoleResponse,
  UpdateUserRequest,
  UserQuery,
  UserResponse,
} from '../models/user-admin.model';

@Injectable({ providedIn: 'root' })
export class UserAdminApi {
  private readonly http = inject(HttpClient);

  list(query: UserQuery): Observable<PagedResponse<UserResponse>> {
    return this.http.get<PagedResponse<UserResponse>>(`${API_URL}/users`, {
      params: toHttpParams(query),
    });
  }

  get(id: string): Observable<UserResponse> {
    return this.http
      .get<ApiResponse<UserResponse>>(`${API_URL}/users/${id}`)
      .pipe(map((r) => r.data));
  }

  create(req: CreateUserRequest): Observable<CreateUserResponse> {
    return this.http
      .post<ApiResponse<CreateUserResponse>>(`${API_URL}/users`, req)
      .pipe(map((r) => r.data));
  }

  update(id: string, req: UpdateUserRequest): Observable<UserResponse> {
    return this.http
      .put<ApiResponse<UserResponse>>(`${API_URL}/users/${id}`, req)
      .pipe(map((r) => r.data));
  }

  deactivate(id: string): Observable<UserResponse> {
    return this.http
      .post<ApiResponse<UserResponse>>(`${API_URL}/users/${id}/deactivate`, {})
      .pipe(map((r) => r.data));
  }

  activate(id: string): Observable<UserResponse> {
    return this.http
      .post<ApiResponse<UserResponse>>(`${API_URL}/users/${id}/activate`, {})
      .pipe(map((r) => r.data));
  }

  resetPassword(id: string): Observable<ResetPasswordResponse> {
    return this.http
      .post<ApiResponse<ResetPasswordResponse>>(`${API_URL}/users/${id}/reset-password`, {})
      .pipe(map((r) => r.data));
  }

  updateRoles(id: string, roles: string[]): Observable<UserResponse> {
    return this.http
      .put<ApiResponse<UserResponse>>(`${API_URL}/users/${id}/roles`, { roles })
      .pipe(map((r) => r.data));
  }

  listRoles(): Observable<RoleResponse[]> {
    return this.http
      .get<ApiResponse<RoleResponse[]>>(`${API_URL}/roles`)
      .pipe(map((r) => r.data));
  }
}
