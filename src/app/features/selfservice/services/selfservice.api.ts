import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { FileDownloadService } from '../../../core/services/file-download.service';
import { ApiResponse, PagedResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  CreateHrRequest,
  HomeAnnouncement,
  HomeLeaveBalance,
  HomeTask,
  HrRequestQuery,
  HrRequestResponse,
  MyProfileResponse,
  MyScheduleResponse,
  ScheduleDay,
} from '../models/selfservice.model';

interface BackendScheduleDay {
  date: string;
  kind: 'WORKDAY' | 'NON_WORKING' | 'NOT_SCHEDULED' | 'HOLIDAY' | 'OFF';
  intervals?: readonly { start: string; end: string }[] | null;
  source?: string | null;
  calendarName?: string | null;
}

function normalizeSchedule(
  payload: MyScheduleResponse | readonly BackendScheduleDay[] | null | undefined,
): MyScheduleResponse {
  if (!payload) {
    return { days: [] };
  }
  if (!Array.isArray(payload)) {
    return { days: Array.isArray((payload as MyScheduleResponse).days) ? (payload as MyScheduleResponse).days : [] };
  }
  const days: ScheduleDay[] = [];
  for (const day of payload) {
    if (day.kind === 'NOT_SCHEDULED') {
      continue;
    }
    const kind: ScheduleDay['kind'] =
      day.kind === 'WORKDAY'
        ? 'WORKDAY'
        : day.kind === 'HOLIDAY' || day.source === 'CALENDAR' || !!day.calendarName
          ? 'HOLIDAY'
          : 'OFF';
    const first = day.intervals?.[0];
    const last = day.intervals?.[day.intervals.length - 1];
    days.push({
      date: day.date,
      kind,
      start: first?.start ? first.start.slice(0, 5) : null,
      end: last?.end ? last.end.slice(0, 5) : null,
    });
  }
  return { days };
}

@Injectable({ providedIn: 'root' })
export class SelfserviceApi {
  private readonly http = inject(HttpClient);
  private readonly files = inject(FileDownloadService);

  profile(): Observable<MyProfileResponse> {
    return this.data(this.http.get<ApiResponse<MyProfileResponse>>(`${API_URL}/me`));
  }

  schedule(from: string, to: string): Observable<MyScheduleResponse> {
    return this.data(
      this.http.get<ApiResponse<MyScheduleResponse | BackendScheduleDay[]>>(
        `${API_URL}/me/work-schedule`,
        {
          params: toHttpParams({ from, to }),
        },
      ),
    ).pipe(map((payload) => normalizeSchedule(payload)));
  }

  myRequests(query: HrRequestQuery): Observable<PagedResponse<HrRequestResponse>> {
    return this.http.get<PagedResponse<HrRequestResponse>>(`${API_URL}/me/hr-requests`, {
      params: toHttpParams({ ...query }),
    });
  }

  create(request: CreateHrRequest): Observable<HrRequestResponse> {
    return this.data(
      this.http.post<ApiResponse<HrRequestResponse>>(`${API_URL}/me/hr-requests`, request),
    );
  }

  withdraw(id: string): Observable<HrRequestResponse> {
    return this.data(
      this.http.post<ApiResponse<HrRequestResponse>>(
        `${API_URL}/me/hr-requests/${id}/withdraw`,
        null,
      ),
    );
  }

  downloadResponse(request: HrRequestResponse): Observable<void> {
    return this.files.download(
      `${API_URL}/me/hr-requests/${request.id}/file`,
      request.file?.fileName ?? 'document',
    );
  }

  requests(query: HrRequestQuery): Observable<PagedResponse<HrRequestResponse>> {
    return this.http.get<PagedResponse<HrRequestResponse>>(`${API_URL}/hr-requests`, {
      params: toHttpParams({ ...query }),
    });
  }

  request(id: string): Observable<HrRequestResponse> {
    return this.data(this.http.get<ApiResponse<HrRequestResponse>>(`${API_URL}/hr-requests/${id}`));
  }

  /** Makes the caller responsible. The reason is needed to take it over from another officer. */
  take(id: string, reason: string | null): Observable<HrRequestResponse> {
    return this.act(id, 'take', { reason });
  }

  reject(id: string, reason: string): Observable<HrRequestResponse> {
    return this.act(id, 'reject', { reason });
  }

  /** Needs a text, a file or both. */
  complete(
    id: string,
    responseText: string | null,
    file: File | null,
  ): Observable<HrRequestResponse> {
    const form = new FormData();
    form.append('data', new Blob([JSON.stringify({ responseText })], { type: 'application/json' }));
    if (file) {
      form.append('file', file);
    }
    return this.act(id, 'complete', form);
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

  private act(id: string, action: string, body: object): Observable<HrRequestResponse> {
    return this.data(
      this.http.post<ApiResponse<HrRequestResponse>>(
        `${API_URL}/hr-requests/${id}/${action}`,
        body,
      ),
    );
  }

  private data<T>(response: Observable<ApiResponse<T>>): Observable<T> {
    return response.pipe(map(({ data }) => data));
  }
}
