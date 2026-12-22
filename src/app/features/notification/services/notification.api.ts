import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { ApiResponse, PagedResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  AnnouncementQuery,
  AnnouncementRequest,
  AnnouncementResponse,
  MyAnnouncement,
  NotificationQuery,
  NotificationResponse,
  UpdateAnnouncementRequest,
} from '../models/notification.model';

/** The unread count is read by NotificationCountStore in core. */
@Injectable({ providedIn: 'root' })
export class NotificationApi {
  private readonly http = inject(HttpClient);

  list(query: NotificationQuery): Observable<PagedResponse<NotificationResponse>> {
    return this.http.get<PagedResponse<NotificationResponse>>(`${API_URL}/me/notifications`, {
      params: toHttpParams({ ...query }),
    });
  }

  markRead(id: string): Observable<void> {
    return this.http.post<void>(`${API_URL}/me/notifications/${id}/read`, null);
  }

  markAllRead(): Observable<void> {
    return this.http.post<void>(`${API_URL}/me/notifications/read-all`, null);
  }

  myAnnouncements(page: number, size: number): Observable<PagedResponse<MyAnnouncement>> {
    return this.http.get<PagedResponse<MyAnnouncement>>(`${API_URL}/me/announcements`, {
      params: toHttpParams({ page, size }),
    });
  }

  announcements(query: AnnouncementQuery): Observable<PagedResponse<AnnouncementResponse>> {
    return this.http.get<PagedResponse<AnnouncementResponse>>(`${API_URL}/announcements`, {
      params: toHttpParams({ ...query }),
    });
  }

  announcement(id: string): Observable<AnnouncementResponse> {
    return this.data(
      this.http.get<ApiResponse<AnnouncementResponse>>(`${API_URL}/announcements/${id}`),
    );
  }

  create(request: AnnouncementRequest): Observable<AnnouncementResponse> {
    return this.data(
      this.http.post<ApiResponse<AnnouncementResponse>>(`${API_URL}/announcements`, request),
    );
  }

  update(id: string, request: UpdateAnnouncementRequest): Observable<AnnouncementResponse> {
    return this.data(
      this.http.put<ApiResponse<AnnouncementResponse>>(`${API_URL}/announcements/${id}`, request),
    );
  }

  publish(id: string): Observable<AnnouncementResponse> {
    return this.data(
      this.http.post<ApiResponse<AnnouncementResponse>>(
        `${API_URL}/announcements/${id}/publish`,
        null,
      ),
    );
  }

  withdraw(id: string): Observable<AnnouncementResponse> {
    return this.data(
      this.http.post<ApiResponse<AnnouncementResponse>>(
        `${API_URL}/announcements/${id}/withdraw`,
        null,
      ),
    );
  }

  private data<T>(response: Observable<ApiResponse<T>>): Observable<T> {
    return response.pipe(map(({ data }) => data));
  }
}
