import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { PagedResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import { NotificationQuery, NotificationResponse } from '../models/notification.model';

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
}
