/**
 * Pure time and leave rules (ATT, LV). In production the API enforces these
 * inside a transaction; they run here so the prototype behaves like the SRS.
 * No statutory values are assumed: limits marked "proposed" need team sign-off.
 */
import { countLeaveDays, rangesOverlap, toMinutes, type ScheduleLike } from "@/lib/time";
import type { LeaveBalance, LeaveRequest, LeaveType, OvertimeRequest } from "@/mocks/time";

export type Errors = Record<string, string>;

/** Proposed sanity limit for one overtime entry; not a legal limit. */
export const OVERTIME_MAX_HOURS = 12;

/** Days still bookable: entitlement plus adjustments, minus used and pending reservations (LV-04). */
export function availableDays(balance: Pick<LeaveBalance, "entitled" | "used" | "adjustments">, pendingDays: number) {
  const adjusted = balance.adjustments.reduce((n, a) => n + a.days, 0);
  return balance.entitled + adjusted - balance.used - pendingDays;
}

/** Sum of an employee's pending requests of one type, optionally excluding one request. */
export function pendingDays(requests: LeaveRequest[], employeeId: string, typeId: string, excludeId?: string) {
  return requests.filter((l) => l.employeeId === employeeId && l.typeId === typeId && l.status === "pending" && l.id !== excludeId).reduce((n, l) => n + l.days, 0);
}

export interface LeaveDraft {
  employeeId: string;
  typeId: string;
  start: string;
  end: string;
  halfDay: "am" | "pm" | null;
  reason: string;
}

/** LV-02..04: dates, half-day, scheduled workdays, overlap and balance after reservations. */
export function validateLeave(
  draft: LeaveDraft,
  ctx: { requests: LeaveRequest[]; type: LeaveType | undefined; balance: LeaveBalance | undefined; schedule: ScheduleLike; holidays: string[] },
): { days: number; errors: Errors } {
  const errors: Errors = {};
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (!ctx.type) errors["typeId"] = "Choose a leave type";
  if (!iso.test(draft.start)) errors["start"] = "Enter a start date";
  if (!iso.test(draft.end)) errors["end"] = "Enter an end date";
  else if (draft.end < draft.start) errors["end"] = "The end date can't be before the start date";
  if (draft.halfDay && draft.start !== draft.end) errors["halfDay"] = "A half day must start and end on the same date";
  if (draft.reason.trim().length < 3) errors["reason"] = "Enter a reason";
  if (errors["start"] || errors["end"]) return { days: 0, errors };

  const days = countLeaveDays(draft.start, draft.end, Boolean(draft.halfDay), ctx.schedule, ctx.holidays);
  if (days === 0) errors["end"] = "These dates include no scheduled workdays (weekends, unscheduled days and holidays don't count)";

  const clash = ctx.requests.find(
    (l) => l.employeeId === draft.employeeId && (l.status === "pending" || l.status === "approved") && rangesOverlap(l.start, l.end, draft.start, draft.end),
  );
  // Two half days on the same date (morning and afternoon) don't overlap.
  const halfDayPair = clash && clash.halfDay && draft.halfDay && clash.halfDay !== draft.halfDay && clash.start === draft.start;
  if (clash && !halfDayPair) errors["start"] = `Overlaps ${clash.id} (${clash.status}). Choose other dates or cancel that request first.`;

  if (ctx.type?.paid && ctx.type.entitlementDays !== null && days > 0) {
    const balance = ctx.balance ?? { entitled: ctx.type.entitlementDays, used: 0, adjustments: [] };
    const left = availableDays(balance, pendingDays(ctx.requests, draft.employeeId, ctx.type.id));
    if (days > left) errors["typeId"] = `Only ${Math.max(0, left)} ${ctx.type.name.toLowerCase()} days are available after pending requests; this request needs ${days}.`;
  }
  return { days, errors };
}

export interface OvertimeDraft {
  employeeId: string;
  date: string;
  hours: number;
  reason: string;
}

/** ATT-06: one overtime entry per date, worked (not future) dates, positive hours. */
export function validateOvertime(draft: OvertimeDraft, ctx: { requests: OvertimeRequest[]; today: string }): Errors {
  const errors: Errors = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) errors["date"] = "Enter the date worked";
  else if (draft.date > ctx.today) errors["date"] = "Overtime is requested after it is worked";
  else if (ctx.requests.some((o) => o.employeeId === draft.employeeId && o.date === draft.date && o.status !== "rejected"))
    errors["date"] = "There is already an overtime request for this date";
  if (!(draft.hours > 0) || draft.hours > OVERTIME_MAX_HOURS || Math.round(draft.hours * 4) !== draft.hours * 4)
    errors["hours"] = `Enter hours between 0.25 and ${OVERTIME_MAX_HOURS}, in quarter hours`;
  if (draft.reason.trim().length < 5) errors["reason"] = "Describe the work (at least 5 characters)";
  return errors;
}

export interface ScheduleDraft {
  days: number[];
  start: string;
  end: string;
  effectiveDate: string;
}

/** ATT-01: fixed, same-day schedules only (overnight and rotating shifts are out of scope). */
export function validateSchedule(draft: ScheduleDraft): Errors {
  const errors: Errors = {};
  if (draft.days.length === 0) errors["days"] = "Choose at least one workday";
  if (!/^\d{2}:\d{2}$/.test(draft.start)) errors["start"] = "Enter a start time";
  if (!/^\d{2}:\d{2}$/.test(draft.end)) errors["end"] = "Enter an end time";
  else if (!errors["start"] && toMinutes(draft.end) <= toMinutes(draft.start)) errors["end"] = "The end time must be after the start time on the same day";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.effectiveDate)) errors["effectiveDate"] = "Enter the date this schedule starts";
  return errors;
}

export interface CorrectionDraft {
  checkIn: string | null;
  checkOut: string | null;
  reason: string;
}

/** ATT-05: corrections need a reason and a real change; check-out must follow check-in. */
export function validateCorrection(original: { checkIn: string | null; checkOut: string | null }, draft: CorrectionDraft): Errors {
  const errors: Errors = {};
  if (!draft.checkIn && draft.checkOut) errors["checkIn"] = "A check-out needs a check-in";
  if (draft.checkIn && draft.checkOut && toMinutes(draft.checkOut) <= toMinutes(draft.checkIn)) errors["checkOut"] = "Check-out must be after check-in";
  if (draft.checkIn === original.checkIn && draft.checkOut === original.checkOut) errors["checkIn"] ??= "Change at least one time";
  if (draft.reason.trim().length < 5) errors["reason"] = "A reason is required (at least 5 characters)";
  return errors;
}

/** Weekly scheduled hours, for the schedules table. */
export function weeklyHours(s: ScheduleLike) {
  return ((toMinutes(s.end) - toMinutes(s.start)) * s.days.length) / 60;
}
