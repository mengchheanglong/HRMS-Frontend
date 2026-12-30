import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { ApiResponse, PagedResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  CreateUserRequest,
  RoleResponse,
  TemporaryPasswordResponse,
  UpdateRolesRequest,
  UpdateUserRequest,
  UserQuery,
  UserResponse,
} from '../models/user-admin.model';

@Injectable({ providedIn: 'root' })
export class UserAdminApi {
  private readonly http = inject(HttpClient);
  private readonly usersUrl = `${API_URL}/users`;

  list(query: UserQuery) {
    return this.http.get<PagedResponse<UserResponse>>(this.usersUrl, {
      params: toHttpParams({ ...query }),
    });
  }

  get(id: string) {
    return this.http.get<ApiResponse<UserResponse>>(this.userUrl(id)).pipe(map(({ data }) => data));
  }

  create(request: CreateUserRequest) {
    return this.http
      .post<ApiResponse<TemporaryPasswordResponse>>(this.usersUrl, request)
      .pipe(map(({ data }) => data));
  }

  update(id: string, request: UpdateUserRequest) {
    return this.http
      .put<ApiResponse<UserResponse>>(this.userUrl(id), request)
      .pipe(map(({ data }) => data));
  }

  activate(id: string) {
    return this.http
      .post<ApiResponse<UserResponse>>(`${this.userUrl(id)}/activate`, {})
      .pipe(map(({ data }) => data));
  }

  deactivate(id: string) {
    return this.http
      .post<ApiResponse<UserResponse>>(`${this.userUrl(id)}/deactivate`, {})
      .pipe(map(({ data }) => data));
  }

  resetPassword(id: string) {
    return this.http
      .post<ApiResponse<TemporaryPasswordResponse>>(`${this.userUrl(id)}/reset-password`, {})
      .pipe(map(({ data }) => data));
  }

  replaceRoles(id: string, request: UpdateRolesRequest) {
    return this.http
      .put<ApiResponse<UserResponse>>(`${this.userUrl(id)}/roles`, request)
      .pipe(map(({ data }) => data));
  }

  roles() {
    return this.http
      .get<ApiResponse<RoleResponse[]>>(`${API_URL}/roles`)
      .pipe(map(({ data }) => data));
  }

  private userUrl(id: string): string {
    return `${this.usersUrl}/${encodeURIComponent(id)}`;
  }
}
