import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { ApiResponse, PagedResponse } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';
import {
  ChecklistResponse,
  ChecklistTemplateResponse,
  ChecklistType,
  DepartureResponse,
  DepartureType,
  EquipmentResponse,
  TaskResponse,
  TaskStatus,
} from '../models/lifecycle.model';

@Injectable({ providedIn: 'root' })
export class LifecycleApi {
  private readonly http = inject(HttpClient);

  listTemplates(type?: ChecklistType | null): Observable<ChecklistTemplateResponse[]> {
    return this.http
      .get<ApiResponse<ChecklistTemplateResponse[]>>(`${API_URL}/checklist-templates`, {
        params: toHttpParams({ type }),
      })
      .pipe(map((r) => r.data));
  }

  getTemplate(id: string): Observable<ChecklistTemplateResponse> {
    return this.http
      .get<ApiResponse<ChecklistTemplateResponse>>(`${API_URL}/checklist-templates/${id}`)
      .pipe(map((r) => r.data));
  }

  createTemplate(req: object): Observable<ChecklistTemplateResponse> {
    return this.http
      .post<ApiResponse<ChecklistTemplateResponse>>(`${API_URL}/checklist-templates`, req)
      .pipe(map((r) => r.data));
  }

  updateTemplate(id: string, req: object): Observable<ChecklistTemplateResponse> {
    return this.http
      .put<ApiResponse<ChecklistTemplateResponse>>(`${API_URL}/checklist-templates/${id}`, req)
      .pipe(map((r) => r.data));
  }

  listChecklists(query: { type?: string | null; status?: string | null; page?: number; size?: number }): Observable<PagedResponse<ChecklistResponse>> {
    return this.http.get<PagedResponse<ChecklistResponse>>(`${API_URL}/checklists`, {
      params: toHttpParams(query),
    });
  }

  startChecklist(req: { employeeId: string; templateId: string | null; startDate: string }): Observable<ChecklistResponse> {
    return this.http
      .post<ApiResponse<ChecklistResponse>>(`${API_URL}/checklists`, req)
      .pipe(map((r) => r.data));
  }

  getChecklist(id: string): Observable<ChecklistResponse> {
    return this.http
      .get<ApiResponse<ChecklistResponse>>(`${API_URL}/checklists/${id}`)
      .pipe(map((r) => r.data));
  }

  completeTask(id: string, note?: string | null): Observable<TaskResponse> {
    return this.http
      .post<ApiResponse<TaskResponse>>(`${API_URL}/checklist-tasks/${id}/complete`, { note: note || null })
      .pipe(map((r) => r.data));
  }

  waiveTask(id: string, reason: string): Observable<TaskResponse> {
    return this.http
      .post<ApiResponse<TaskResponse>>(`${API_URL}/checklist-tasks/${id}/waive`, { reason })
      .pipe(map((r) => r.data));
  }

  reopenTask(id: string, reason: string): Observable<TaskResponse> {
    return this.http
      .post<ApiResponse<TaskResponse>>(`${API_URL}/checklist-tasks/${id}/reopen`, { reason })
      .pipe(map((r) => r.data));
  }

  myTasks(status?: TaskStatus | null): Observable<PagedResponse<TaskResponse>> {
    return this.http.get<PagedResponse<TaskResponse>>(`${API_URL}/me/checklist-tasks`, {
      params: toHttpParams({ status, size: 50 }),
    });
  }

  listDepartures(query: { status?: string | null; page?: number; size?: number }): Observable<PagedResponse<DepartureResponse>> {
    return this.http.get<PagedResponse<DepartureResponse>>(`${API_URL}/departures`, {
      params: toHttpParams(query),
    });
  }

  createDeparture(req: {
    employeeId: string;
    departureDate: string;
    type: DepartureType;
    reason: string;
    templateId: string | null;
  }): Observable<DepartureResponse> {
    return this.http
      .post<ApiResponse<DepartureResponse>>(`${API_URL}/departures`, req)
      .pipe(map((r) => r.data));
  }

  getDeparture(id: string): Observable<DepartureResponse> {
    return this.http
      .get<ApiResponse<DepartureResponse>>(`${API_URL}/departures/${id}`)
      .pipe(map((r) => r.data));
  }

  clearDeparture(id: string): Observable<DepartureResponse> {
    return this.http
      .post<ApiResponse<DepartureResponse>>(`${API_URL}/departures/${id}/clear`, {})
      .pipe(map((r) => r.data));
  }

  cancelDeparture(id: string, reason: string): Observable<DepartureResponse> {
    return this.http
      .post<ApiResponse<DepartureResponse>>(`${API_URL}/departures/${id}/cancel`, { reason })
      .pipe(map((r) => r.data));
  }

  listEquipment(query: { returned?: boolean | null; q?: string | null } = {}): Observable<EquipmentResponse[]> {
    return this.http
      .get<ApiResponse<EquipmentResponse[]>>(`${API_URL}/equipment`, { params: toHttpParams(query) })
      .pipe(map((r) => r.data));
  }

  issueEquipment(req: {
    employeeId: string;
    itemName: string;
    serialNo: string | null;
    issuedOn: string;
    note: string | null;
  }): Observable<EquipmentResponse> {
    return this.http
      .post<ApiResponse<EquipmentResponse>>(`${API_URL}/equipment`, req)
      .pipe(map((r) => r.data));
  }

  returnEquipment(id: string, returnedOn: string, returnCondition: string): Observable<EquipmentResponse> {
    return this.http
      .post<ApiResponse<EquipmentResponse>>(`${API_URL}/equipment/${id}/return`, {
        returnedOn,
        returnCondition,
      })
      .pipe(map((r) => r.data));
  }
}
