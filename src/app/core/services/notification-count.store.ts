import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { ApiResponse } from '../../shared/models/api.model';
import { API_URL } from '../config/api';

/** Unread notifications, shown on the bell. The notification feature decides when to refresh it. */
@Injectable({ providedIn: 'root' })
export class NotificationCountStore {
  private readonly http = inject(HttpClient);
  private readonly unread = signal(0);

  readonly count = this.unread.asReadonly();

  refresh(): void {
    this.http
      .get<ApiResponse<{ count: number }>>(`${API_URL}/me/notifications/unread-count`)
      .subscribe({
        next: ({ data }) => this.unread.set(data.count),
        // The bell is not worth an error message. The next refresh corrects it.
        error: () => undefined,
      });
  }

  clear(): void {
    this.unread.set(0);
  }
}
