import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { ApiResponse, PagedResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  CancellationResponse,
  DayPart,
  LeaveBalanceResponse,
  LeaveCalendarItem,
  LeavePreviewResponse,
  LeaveRequestResponse,
  LeaveTypeResponse,
  LedgerEntryResponse,
} from '../models/leave.model';

@Injectable({ providedIn: 'root' })
export class LeaveApi {
  private readonly http = inject(HttpClient);

  listTypes(): Observable<LeaveTypeResponse[]> {
    return this.http.get<ApiResponse<LeaveTypeResponse[]>>(`${API_URL}/leave-types`).pipe(map((r) => r.data));
  }

  createType(req: {
    code: string;
    name: string;
    balanceTracked: boolean;
    confidential: boolean;
  }): Observable<LeaveTypeResponse> {
    return this.http.post<ApiResponse<LeaveTypeResponse>>(`${API_URL}/leave-types`, req).pipe(map((r) => r.data));
  }

  deactivateType(id: string): Observable<LeaveTypeResponse> {
    return this.http
      .post<ApiResponse<LeaveTypeResponse>>(`${API_URL}/leave-types/${id}/deactivate`, {})
      .pipe(map((r) => r.data));
  }

  listBalances(query: { year: number; page?: number; size?: number }): Observable<PagedResponse<LeaveBalanceResponse>> {
    return this.http.get<PagedResponse<LeaveBalanceResponse>>(`${API_URL}/leave-balances`, {
      params: toHttpParams(query),
    });
  }

  myBalances(year: number): Observable<LeaveBalanceResponse[]> {
    return this.http
      .get<ApiResponse<LeaveBalanceResponse[]>>(`${API_URL}/me/leave-balances`, { params: toHttpParams({ year }) })
      .pipe(map((r) => r.data));
  }

  recordOpening(req: {
    employeeId: string;
    leaveTypeId: string;
    year: number;
    quantity: string;
    reason: string;
  }): Observable<LedgerEntryResponse> {
    return this.http
      .post<ApiResponse<LedgerEntryResponse>>(`${API_URL}/leave-ledger/openings`, req)
      .pipe(map((r) => r.data));
  }

  bulkOpenings(req: {
    leaveTypeId: string;
    year: number;
    quantity: string;
    reason: string;
  }): Observable<{ created: number; skipped: number }> {
    return this.http
      .post<ApiResponse<{ created: number; skipped: number }>>(`${API_URL}/leave-ledger/openings/bulk`, req)
      .pipe(map((r) => r.data));
  }

  recordAdjustment(req: {
    employeeId: string;
    leaveTypeId: string;
    year: number;
    quantity: string;
    reason: string;
  }): Observable<LedgerEntryResponse> {
    return this.http
      .post<ApiResponse<LedgerEntryResponse>>(`${API_URL}/leave-ledger/adjustments`, req)
      .pipe(map((r) => r.data));
  }

  preview(req: {
    leaveTypeId: string;
    startDate: string;
    endDate: string;
    dayPart: DayPart;
  }): Observable<LeavePreviewResponse> {
    return this.http
      .post<ApiResponse<LeavePreviewResponse>>(`${API_URL}/me/leave-requests/preview`, req)
      .pipe(map((r) => r.data));
  }

  myRequests(year?: number | null): Observable<LeaveRequestResponse[]> {
    return this.http
      .get<ApiResponse<LeaveRequestResponse[]>>(`${API_URL}/me/leave-requests`, { params: toHttpParams({ year }) })
      .pipe(map((r) => r.data));
  }

  myRequestDetail(id: string): Observable<LeaveRequestResponse> {
    return this.http
      .get<ApiResponse<LeaveRequestResponse>>(`${API_URL}/me/leave-requests/${id}`)
      .pipe(map((r) => r.data));
  }

  submit(req: {
    requestKey: string;
    leaveTypeId: string;
    startDate: string;
    endDate: string;
    dayPart: DayPart;
    approverNote: string | null;
    privateReason: string | null;
  }): Observable<LeaveRequestResponse> {
    return this.http
      .post<ApiResponse<LeaveRequestResponse>>(`${API_URL}/me/leave-requests`, req)
      .pipe(map((r) => r.data));
  }

  withdraw(id: string): Observable<LeaveRequestResponse> {
    return this.http
      .post<ApiResponse<LeaveRequestResponse>>(`${API_URL}/me/leave-requests/${id}/withdraw`, {})
      .pipe(map((r) => r.data));
  }

  requestCancellation(id: string, reason: string): Observable<CancellationResponse> {
    return this.http
      .post<ApiResponse<CancellationResponse>>(`${API_URL}/me/leave-requests/${id}/cancellation`, { reason })
      .pipe(map((r) => r.data));
  }

  listRequests(query: {
    state?: string | null;
    assignedToMe?: boolean | null;
    page?: number;
    size?: number;
  }): Observable<PagedResponse<LeaveRequestResponse>> {
    return this.http.get<PagedResponse<LeaveRequestResponse>>(`${API_URL}/leave-requests`, {
      params: toHttpParams(query),
    });
  }

  getRequest(id: string): Observable<LeaveRequestResponse> {
    return this.http
      .get<ApiResponse<LeaveRequestResponse>>(`${API_URL}/leave-requests/${id}`)
      .pipe(map((r) => r.data));
  }

  approve(id: string, version: number, expectedQuantity: string, takeoverReason?: string | null): Observable<LeaveRequestResponse> {
    return this.http
      .post<ApiResponse<LeaveRequestResponse>>(`${API_URL}/leave-requests/${id}/approve`, {
        version,
        expectedQuantity,
        takeoverReason: takeoverReason || null,
      })
      .pipe(map((r) => r.data));
  }

  reject(id: string, reason: string, takeoverReason?: string | null): Observable<LeaveRequestResponse> {
    return this.http
      .post<ApiResponse<LeaveRequestResponse>>(`${API_URL}/leave-requests/${id}/reject`, {
        reason,
        takeoverReason: takeoverReason || null,
      })
      .pipe(map((r) => r.data));
  }

  directCancel(id: string, reason: string): Observable<LeaveRequestResponse> {
    return this.http
      .post<ApiResponse<LeaveRequestResponse>>(`${API_URL}/leave-requests/${id}/cancel`, { reason })
      .pipe(map((r) => r.data));
  }

  listCancellations(query: { state?: string | null; assignedToMe?: boolean | null }): Observable<CancellationResponse[]> {
    return this.http
      .get<ApiResponse<CancellationResponse[]>>(`${API_URL}/leave-cancellations`, { params: toHttpParams(query) })
      .pipe(map((r) => r.data));
  }

  acceptCancellation(id: string): Observable<CancellationResponse> {
    return this.http
      .post<ApiResponse<CancellationResponse>>(`${API_URL}/leave-cancellations/${id}/accept`, {})
      .pipe(map((r) => r.data));
  }

  declineCancellation(id: string, reason: string): Observable<CancellationResponse> {
    return this.http
      .post<ApiResponse<CancellationResponse>>(`${API_URL}/leave-cancellations/${id}/decline`, { reason })
      .pipe(map((r) => r.data));
  }

  calendar(from: string, to: string): Observable<LeaveCalendarItem[]> {
    return this.http
      .get<ApiResponse<LeaveCalendarItem[]>>(`${API_URL}/leave-calendar`, { params: toHttpParams({ from, to }) })
      .pipe(map((r) => r.data));
  }
}
