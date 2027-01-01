import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { ApiResponse, PagedResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  AttendanceDayResponse,
  CalendarEntryResponse,
  CorrectionResponse,
  OvertimeResponse,
  PatternDayDto,
  ScheduleAssignmentResponse,
  TodayResponse,
  WorkPatternResponse,
} from '../models/attendance.model';

@Injectable({ providedIn: 'root' })
export class AttendanceApi {
  private readonly http = inject(HttpClient);

  // Self attendance
  today(): Observable<TodayResponse> {
    return this.http.get<ApiResponse<TodayResponse>>(`${API_URL}/me/attendance/today`).pipe(map((r) => r.data));
  }

  checkIn(): Observable<TodayResponse> {
    return this.http.post<ApiResponse<TodayResponse>>(`${API_URL}/me/attendance/check-in`, {}).pipe(map((r) => r.data));
  }

  checkOut(): Observable<TodayResponse> {
    return this.http.post<ApiResponse<TodayResponse>>(`${API_URL}/me/attendance/check-out`, {}).pipe(map((r) => r.data));
  }

  myDays(from: string, to: string): Observable<AttendanceDayResponse[]> {
    return this.http
      .get<ApiResponse<AttendanceDayResponse[]>>(`${API_URL}/me/attendance`, { params: toHttpParams({ from, to }) })
      .pipe(map((r) => r.data));
  }

  myCorrections(state?: string | null): Observable<CorrectionResponse[]> {
    return this.http
      .get<ApiResponse<CorrectionResponse[]>>(`${API_URL}/me/attendance/corrections`, {
        params: toHttpParams({ state }),
      })
      .pipe(map((r) => r.data));
  }

  requestCorrection(req: {
    workDate: string;
    checkIn: string;
    checkOut: string | null;
    reason: string;
  }): Observable<CorrectionResponse> {
    return this.http
      .post<ApiResponse<CorrectionResponse>>(`${API_URL}/me/attendance/corrections`, req)
      .pipe(map((r) => r.data));
  }

  withdrawCorrection(id: string): Observable<CorrectionResponse> {
    return this.http
      .post<ApiResponse<CorrectionResponse>>(`${API_URL}/me/attendance/corrections/${id}/withdraw`, {})
      .pipe(map((r) => r.data));
  }

  // Team / HR attendance
  listDays(query: {
    from: string;
    to: string;
    employeeId?: string | null;
    status?: string | null;
    page?: number;
    size?: number;
  }): Observable<PagedResponse<AttendanceDayResponse>> {
    return this.http.get<PagedResponse<AttendanceDayResponse>>(`${API_URL}/attendance`, {
      params: toHttpParams(query),
    });
  }

  dayDetail(employeeId: string, date: string): Observable<AttendanceDayResponse> {
    return this.http
      .get<ApiResponse<AttendanceDayResponse>>(`${API_URL}/attendance/${employeeId}/${date}`)
      .pipe(map((r) => r.data));
  }

  listCorrections(query: { state?: string | null; assignedToMe?: boolean | null }): Observable<CorrectionResponse[]> {
    return this.http
      .get<ApiResponse<CorrectionResponse[]>>(`${API_URL}/attendance-corrections`, {
        params: toHttpParams(query),
      })
      .pipe(map((r) => r.data));
  }

  approveCorrection(id: string, reason?: string | null): Observable<CorrectionResponse> {
    return this.http
      .post<ApiResponse<CorrectionResponse>>(`${API_URL}/attendance-corrections/${id}/approve`, { reason })
      .pipe(map((r) => r.data));
  }

  rejectCorrection(id: string, reason: string): Observable<CorrectionResponse> {
    return this.http
      .post<ApiResponse<CorrectionResponse>>(`${API_URL}/attendance-corrections/${id}/reject`, { reason })
      .pipe(map((r) => r.data));
  }

  directCorrection(req: {
    employeeId: string;
    workDate: string;
    checkIn: string | null;
    checkOut: string | null;
    noAttendance: boolean;
    reason: string;
  }): Observable<CorrectionResponse> {
    return this.http
      .post<ApiResponse<CorrectionResponse>>(`${API_URL}/attendance/direct-corrections`, req)
      .pipe(map((r) => r.data));
  }

  // Schedules & holidays
  listPatterns(): Observable<WorkPatternResponse[]> {
    return this.http.get<ApiResponse<WorkPatternResponse[]>>(`${API_URL}/work-patterns`).pipe(map((r) => r.data));
  }

  createPattern(req: { name: string; days: PatternDayDto[] }): Observable<WorkPatternResponse> {
    return this.http
      .post<ApiResponse<WorkPatternResponse>>(`${API_URL}/work-patterns`, req)
      .pipe(map((r) => r.data));
  }

  deactivatePattern(id: string): Observable<WorkPatternResponse> {
    return this.http
      .post<ApiResponse<WorkPatternResponse>>(`${API_URL}/work-patterns/${id}/deactivate`, {})
      .pipe(map((r) => r.data));
  }

  assignSchedule(req: {
    employeeId: string;
    workPatternId: string;
    validFrom: string;
    validTo: string | null;
  }): Observable<ScheduleAssignmentResponse> {
    return this.http
      .post<ApiResponse<ScheduleAssignmentResponse>>(`${API_URL}/schedule-assignments`, req)
      .pipe(map((r) => r.data));
  }

  listCalendarEntries(year: number): Observable<CalendarEntryResponse[]> {
    return this.http
      .get<ApiResponse<CalendarEntryResponse[]>>(`${API_URL}/calendar-entries`, {
        params: toHttpParams({ year }),
      })
      .pipe(map((r) => r.data));
  }

  createCalendarEntry(date: string, name: string): Observable<CalendarEntryResponse> {
    return this.http
      .post<ApiResponse<CalendarEntryResponse>>(`${API_URL}/calendar-entries`, { date, name })
      .pipe(map((r) => r.data));
  }

  withdrawCalendarEntry(id: string): Observable<CalendarEntryResponse> {
    return this.http
      .post<ApiResponse<CalendarEntryResponse>>(`${API_URL}/calendar-entries/${id}/withdraw`, {})
      .pipe(map((r) => r.data));
  }

  // Overtime
  myOvertime(): Observable<OvertimeResponse[]> {
    return this.http.get<ApiResponse<OvertimeResponse[]>>(`${API_URL}/me/overtime-requests`).pipe(map((r) => r.data));
  }

  createOvertime(req: {
    workDate: string;
    startTime: string;
    endTime: string;
    reason: string;
  }): Observable<OvertimeResponse> {
    return this.http
      .post<ApiResponse<OvertimeResponse>>(`${API_URL}/me/overtime-requests`, req)
      .pipe(map((r) => r.data));
  }

  cancelOvertime(id: string): Observable<OvertimeResponse> {
    return this.http
      .post<ApiResponse<OvertimeResponse>>(`${API_URL}/me/overtime-requests/${id}/cancel`, {})
      .pipe(map((r) => r.data));
  }

  listOvertime(query: { status?: string | null; page?: number; size?: number }): Observable<PagedResponse<OvertimeResponse>> {
    return this.http.get<PagedResponse<OvertimeResponse>>(`${API_URL}/overtime-requests`, {
      params: toHttpParams(query),
    });
  }

  approveOvertime(id: string): Observable<OvertimeResponse> {
    return this.http
      .post<ApiResponse<OvertimeResponse>>(`${API_URL}/overtime-requests/${id}/approve`, {})
      .pipe(map((r) => r.data));
  }

  rejectOvertime(id: string, reason: string): Observable<OvertimeResponse> {
    return this.http
      .post<ApiResponse<OvertimeResponse>>(`${API_URL}/overtime-requests/${id}/reject`, { reason })
      .pipe(map((r) => r.data));
  }
}
