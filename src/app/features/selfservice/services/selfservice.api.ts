import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { FileDownloadService } from '../../../core/services/file-download.service';
import { ApiResponse, PagedResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  CreateDocumentRequest,
  DocumentRequestQuery,
  DocumentRequestResponse,
  HomeAnnouncement,
  HomeLeaveBalance,
  HomeTask,
  MyContractResponse,
  MyProfileResponse,
  MyScheduleResponse,
  UpdateMyContactRequest,
} from '../models/selfservice.model';

@Injectable({ providedIn: 'root' })
export class SelfserviceApi {
  private readonly http = inject(HttpClient);
  private readonly files = inject(FileDownloadService);

  profile(): Observable<MyProfileResponse> {
    return this.data(this.http.get<ApiResponse<MyProfileResponse>>(`${API_URL}/me`));
  }

  /** The contract does not say what the answer holds, so load the profile again afterwards. */
  updateContact(request: UpdateMyContactRequest): Observable<void> {
    return this.http.put(`${API_URL}/me/contact`, request).pipe(map(() => undefined));
  }

  /** Null when there is no active contract. */
  contract(): Observable<MyContractResponse | null> {
    return this.data(
      this.http.get<ApiResponse<MyContractResponse | null>>(`${API_URL}/me/contract`),
    );
  }

  schedule(from: string, to: string): Observable<MyScheduleResponse> {
    return this.data(
      this.http.get<ApiResponse<MyScheduleResponse>>(`${API_URL}/me/work-schedule`, {
        params: toHttpParams({ from, to }),
      }),
    );
  }

  myDocumentRequests(
    query: DocumentRequestQuery,
  ): Observable<PagedResponse<DocumentRequestResponse>> {
    return this.http.get<PagedResponse<DocumentRequestResponse>>(
      `${API_URL}/me/document-requests`,
      { params: toHttpParams({ ...query }) },
    );
  }

  createDocumentRequest(request: CreateDocumentRequest): Observable<DocumentRequestResponse> {
    return this.data(
      this.http.post<ApiResponse<DocumentRequestResponse>>(
        `${API_URL}/me/document-requests`,
        request,
      ),
    );
  }

  cancelDocumentRequest(id: string, reason: string): Observable<DocumentRequestResponse> {
    return this.data(
      this.http.post<ApiResponse<DocumentRequestResponse>>(
        `${API_URL}/me/document-requests/${id}/cancel`,
        { reason },
      ),
    );
  }

  downloadDocument(request: DocumentRequestResponse): Observable<void> {
    return this.files.download(
      `${API_URL}/me/document-requests/${request.id}/file`,
      request.file?.fileName ?? 'document',
    );
  }

  documentRequests(
    query: DocumentRequestQuery,
  ): Observable<PagedResponse<DocumentRequestResponse>> {
    return this.http.get<PagedResponse<DocumentRequestResponse>>(`${API_URL}/document-requests`, {
      params: toHttpParams({ ...query }),
    });
  }

  documentRequest(id: string): Observable<DocumentRequestResponse> {
    return this.data(
      this.http.get<ApiResponse<DocumentRequestResponse>>(`${API_URL}/document-requests/${id}`),
    );
  }

  approve(id: string): Observable<DocumentRequestResponse> {
    return this.decide(id, 'approve', null);
  }

  reject(id: string, reason: string): Observable<DocumentRequestResponse> {
    return this.decide(id, 'reject', reason);
  }

  fulfill(id: string, file: File): Observable<DocumentRequestResponse> {
    const form = new FormData();
    form.append('file', file);
    return this.data(
      this.http.post<ApiResponse<DocumentRequestResponse>>(
        `${API_URL}/document-requests/${id}/fulfill`,
        form,
      ),
    );
  }

  // Home reads other modules' own-data endpoints directly, because features never import each other.

  unreadCount(): Observable<number> {
    return this.data(
      this.http.get<ApiResponse<{ count: number }>>(`${API_URL}/me/notifications/unread-count`),
    ).pipe(map(({ count }) => count));
  }

  announcements(size: number): Observable<HomeAnnouncement[]> {
    return this.http
      .get<PagedResponse<HomeAnnouncement>>(`${API_URL}/me/announcements`, {
        params: toHttpParams({ size }),
      })
      .pipe(map(({ data }) => data));
  }

  leaveBalances(year: string): Observable<HomeLeaveBalance[]> {
    return this.http
      .get<PagedResponse<HomeLeaveBalance>>(`${API_URL}/me/leave-balances`, {
        params: toHttpParams({ year }),
      })
      .pipe(map(({ data }) => data));
  }

  openTasks(): Observable<PagedResponse<HomeTask>> {
    return this.http.get<PagedResponse<HomeTask>>(`${API_URL}/me/checklist-tasks`, {
      params: toHttpParams({ status: 'PENDING' }),
    });
  }

  private decide(
    id: string,
    action: 'approve' | 'reject',
    reason: string | null,
  ): Observable<DocumentRequestResponse> {
    return this.data(
      this.http.post<ApiResponse<DocumentRequestResponse>>(
        `${API_URL}/document-requests/${id}/${action}`,
        { reason },
      ),
    );
  }

  private data<T>(response: Observable<ApiResponse<T>>): Observable<T> {
    return response.pipe(map(({ data }) => data));
  }
}
