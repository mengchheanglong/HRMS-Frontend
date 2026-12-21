/**
 * Mutations for the Time screens. Each one re-checks state before changing
 * it, so a decision applies exactly once (LV-06, ATT-06). Simulated only:
 * the API must do the same inside a transaction and write the audit log.
 */
import { inject, Injectable } from "@angular/core";
import { decisionRight } from "@/features/approvals/rules";
import { DemoSession } from "@/lib/session";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { settingsStore } from "@/mocks/settings";
import { MockApiError, updateById } from "@/mocks/store";
import {
  attendanceStore,
  balanceStore,
  leaveStore,
  leaveTypeStore,
  overtimeStore,
  routeApproval,
  scheduleFor,
  scheduleOn,
  scheduleStore,
  type LeaveBalance,
  type LeaveRequest,
  type OvertimeRequest,
  type Schedule,
} from "@/mocks/time";
import { employeeStore } from "@/mocks/db";
import { validateCorrection, validateLeave, validateOvertime, validateSchedule, type CorrectionDraft, type Errors, type LeaveDraft, type OvertimeDraft, type ScheduleDraft } from "./time-rules";

export class ValidationFailed extends Error {
  constructor(readonly errors: Errors) {
    super("Validation failed");
  }
}

export function balanceFor(employeeId: string, typeId: string, list = balanceStore.get()): LeaveBalance | undefined {
  return list.find((b) => b.employeeId === employeeId && b.typeId === typeId);
}

@Injectable({ providedIn: "root" })
export class TimeActions {
  private readonly session = inject(DemoSession);
  private get me() {
    return this.session.person();
  }

  canDecide(request: { assignedTo: string; employeeId: string }) {
    return decisionRight(request, { role: this.session.role(), person: this.me });
  }

  private requireDecision(request: { assignedTo: string; employeeId: string; status: string }) {
    if (request.status !== "pending") throw new MockApiError("CONFLICT", "This request has already been decided.");
    const right = this.canDecide(request);
    if (!right.allowed) throw new MockApiError("FORBIDDEN", right.reason ?? "You can't decide this request.");
  }

  // ----- Leave -------------------------------------------------------------

  submitLeave(draft: LeaveDraft): LeaveRequest {
    const employee = employeeStore.get().find((e) => e.id === draft.employeeId);
    if (!employee) throw new MockApiError("NOT_FOUND", "Employee not found.");
    const requests = leaveStore.get();
    const { days, errors } = validateLeave(draft, {
      requests,
      type: leaveTypeStore.get().find((t) => t.id === draft.typeId),
      balance: balanceFor(draft.employeeId, draft.typeId),
      // Counted against the schedule in effect when the leave starts (a mid-leave schedule change is not split).
      schedule: scheduleOn(draft.employeeId, draft.start),
      holidays: settingsStore.get().holidays.map((h) => h.date),
    });
    if (Object.keys(errors).length) throw new ValidationFailed(errors);
    const route = routeApproval(employee);
    const next = Math.max(...requests.map((l) => Number(l.id.slice(-4)) || 0)) + 1;
    const created: LeaveRequest = {
      id: `LV-2026-${String(next).padStart(4, "0")}`,
      ...draft,
      reason: draft.reason.trim(),
      days,
      submittedDate: DEMO_TODAY,
      status: "pending",
      assignedTo: route.assignedTo,
      assignmentNote: route.note,
    };
    leaveStore.set((list) => [created, ...list]);
    return created;
  }

  /** LV-06: deducts the balance once, at approval. */
  approveLeave(id: string) {
    const request = leaveStore.get().find((l) => l.id === id);
    if (!request) throw new MockApiError("NOT_FOUND", "Request not found.");
    this.requireDecision(request);
    this.adjustUsed(request, +request.days);
    updateById(leaveStore, id, { status: "approved", decision: { by: this.me.id, date: DEMO_TODAY } });
  }

  rejectLeave(id: string, reason: string) {
    const request = leaveStore.get().find((l) => l.id === id);
    if (!request) throw new MockApiError("NOT_FOUND", "Request not found.");
    this.requireDecision(request);
    if (reason.trim().length < 3) throw new MockApiError("VALIDATION", "A rejection reason is required.");
    updateById(leaveStore, id, { status: "rejected", decision: { by: this.me.id, date: DEMO_TODAY, reason: reason.trim() } });
  }

  /** Whether the signed-in user may cancel the request, and why not. */
  cancelRight(request: LeaveRequest): { allowed: boolean; reason?: string } {
    if (request.status === "pending") {
      return request.employeeId === this.me.id ? { allowed: true } : { allowed: false, reason: "Only the employee can withdraw a pending request." };
    }
    if (request.status === "approved") {
      if (!this.session.isHr()) return { allowed: false, reason: "Only HR can cancel approved leave." };
      if (request.start <= DEMO_TODAY) return { allowed: false, reason: "Leave that has started can't be cancelled here." };
      return { allowed: true };
    }
    return { allowed: false };
  }

  /** Pending: releases the reservation. Approved future leave: HR only, restores the balance once. */
  cancelLeave(id: string, reason: string) {
    const request = leaveStore.get().find((l) => l.id === id);
    if (!request) throw new MockApiError("NOT_FOUND", "Request not found.");
    const right = this.cancelRight(request);
    if (!right.allowed) throw new MockApiError("CONFLICT", right.reason ?? "This request can't be cancelled.");
    if (request.status === "approved" && reason.trim().length < 3) throw new MockApiError("VALIDATION", "A cancellation reason is required.");
    if (request.status === "approved") this.adjustUsed(request, -request.days);
    updateById(leaveStore, id, { status: "cancelled", cancellation: { by: this.me.id, date: DEMO_TODAY, reason: reason.trim() || undefined } });
  }

  private adjustUsed(request: LeaveRequest, delta: number) {
    const type = leaveTypeStore.get().find((t) => t.id === request.typeId);
    if (!type || type.entitlementDays === null) return;
    const existing = balanceFor(request.employeeId, request.typeId);
    if (existing) {
      balanceStore.set((list) => list.map((b) => (b === existing ? { ...b, used: Math.max(0, b.used + delta) } : b)));
    } else {
      balanceStore.set((list) => [...list, { employeeId: request.employeeId, typeId: request.typeId, entitled: type.entitlementDays!, used: Math.max(0, delta), adjustments: [] }]);
    }
  }

  /** HR balance adjustment, always with a recorded reason (time and leave rules). */
  adjustBalance(employeeId: string, typeId: string, days: number, reason: string) {
    if (!this.session.isHr()) throw new MockApiError("FORBIDDEN", "Only HR can adjust balances.");
    if (!days || reason.trim().length < 5) throw new MockApiError("VALIDATION", "Enter a non-zero adjustment and a reason.");
    const type = leaveTypeStore.get().find((t) => t.id === typeId);
    if (!type || type.entitlementDays === null) throw new MockApiError("VALIDATION", "This leave type has no balance.");
    const entry = { date: DEMO_TODAY, days, reason: reason.trim(), by: this.me.id };
    const existing = balanceFor(employeeId, typeId);
    balanceStore.set((list) =>
      existing
        ? list.map((b) => (b === existing ? { ...b, adjustments: [...b.adjustments, entry] } : b))
        : [...list, { employeeId, typeId, entitled: type.entitlementDays!, used: 0, adjustments: [entry] }],
    );
  }

  // ----- Overtime ----------------------------------------------------------

  submitOvertime(draft: OvertimeDraft): OvertimeRequest {
    const employee = employeeStore.get().find((e) => e.id === draft.employeeId);
    if (!employee) throw new MockApiError("NOT_FOUND", "Employee not found.");
    const requests = overtimeStore.get();
    const errors = validateOvertime(draft, { requests, today: DEMO_TODAY });
    if (Object.keys(errors).length) throw new ValidationFailed(errors);
    const route = routeApproval(employee);
    const next = Math.max(...requests.map((o) => Number(o.id.slice(-4)) || 0)) + 1;
    const created: OvertimeRequest = {
      id: `OT-2026-${String(next).padStart(4, "0")}`,
      ...draft,
      reason: draft.reason.trim(),
      submittedDate: DEMO_TODAY,
      status: "pending",
      assignedTo: route.assignedTo,
      assignmentNote: route.note,
    };
    overtimeStore.set((list) => [created, ...list]);
    return created;
  }

  /** ATT-06: only approved hours become payroll-eligible. */
  approveOvertime(id: string) {
    const request = overtimeStore.get().find((o) => o.id === id);
    if (!request) throw new MockApiError("NOT_FOUND", "Request not found.");
    this.requireDecision(request);
    updateById(overtimeStore, id, { status: "approved", decision: { by: this.me.id, date: DEMO_TODAY } });
  }

  rejectOvertime(id: string, reason: string) {
    const request = overtimeStore.get().find((o) => o.id === id);
    if (!request) throw new MockApiError("NOT_FOUND", "Request not found.");
    this.requireDecision(request);
    if (reason.trim().length < 3) throw new MockApiError("VALIDATION", "A rejection reason is required.");
    updateById(overtimeStore, id, { status: "rejected", decision: { by: this.me.id, date: DEMO_TODAY, reason: reason.trim() } });
  }

  // ----- Attendance and schedules -----------------------------------------

  /** ATT-05: keeps the original and revised values with the reason. */
  correctAttendance(recordId: string, draft: CorrectionDraft) {
    if (!this.session.isHr()) throw new MockApiError("FORBIDDEN", "Only HR can correct attendance.");
    const record = attendanceStore.get().find((r) => r.id === recordId);
    if (!record) throw new MockApiError("NOT_FOUND", "Record not found.");
    const errors = validateCorrection(record, draft);
    if (Object.keys(errors).length) throw new ValidationFailed(errors);
    updateById(attendanceStore, recordId, {
      checkIn: draft.checkIn,
      checkOut: draft.checkOut,
      status: draft.checkIn ? "present" : record.status === "present" ? "absent" : record.status,
      corrections: [
        ...record.corrections,
        { date: DEMO_TODAY, by: this.me.id, reason: draft.reason.trim(), from: { checkIn: record.checkIn, checkOut: record.checkOut }, to: { checkIn: draft.checkIn, checkOut: draft.checkOut } },
      ],
    });
  }

  /** ATT-01: replaces the schedule and keeps the previous one in its history. */
  assignSchedule(employeeId: string, draft: ScheduleDraft) {
    if (!this.session.isHr()) throw new MockApiError("FORBIDDEN", "Only HR can assign schedules.");
    const errors = validateSchedule(draft);
    if (Object.keys(errors).length) throw new ValidationFailed(errors);
    const current = scheduleFor(employeeId);
    const next: Schedule = {
      employeeId,
      days: [...draft.days].sort(),
      start: draft.start,
      end: draft.end,
      effectiveDate: draft.effectiveDate,
      history: [{ days: current.days, start: current.start, end: current.end, effectiveDate: current.effectiveDate, replacedBy: this.me.id, replacedOn: DEMO_TODAY }, ...(current.history ?? [])],
    };
    scheduleStore.set((list) => (list.some((s) => s.employeeId === employeeId) ? list.map((s) => (s.employeeId === employeeId ? next : s)) : [...list, next]));
  }
}
