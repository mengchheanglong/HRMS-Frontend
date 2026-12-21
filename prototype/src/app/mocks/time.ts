/**
 * Fictional schedules, attendance, leave and overtime data (ATT, LV).
 * Consistent with the dashboard fixtures: today 80 present, 3 absent,
 * 7 on approved leave, 10 part-time staff not scheduled.
 */
import type { Employee } from "@/lib/types";
import { addDays, countLeaveDays, eachDate, fromMinutes, toMinutes, weekday, type ScheduleLike } from "@/lib/time";
import { DEMO_TODAY, departments, employees, personas } from "./fixtures";
import { seeded } from "./random";
import { settingsStore } from "./settings";
import { createStore } from "./store";

const r = seeded(4242);
const active = employees.filter((e) => e.status === "active");

// ---------------------------------------------------------------------------
// Schedules (ATT-01): same-day fixed schedules only
// ---------------------------------------------------------------------------
export interface ScheduleHistoryEntry {
  days: number[];
  start: string;
  end: string;
  effectiveDate: string;
  replacedBy: string;
  replacedOn: string;
}

export interface Schedule {
  employeeId: string;
  days: number[];
  start: string;
  end: string;
  effectiveDate: string;
  history?: ScheduleHistoryEntry[];
}

const partTime = active.filter((e) => e.employmentType === "part_time");
const notScheduledToday = new Set(partTime.slice(0, 10).map((e) => e.id));

export const scheduleStore = createStore<Schedule[]>(
  employees.map((e) => {
    if (e.employmentType === "full_time") {
      return { employeeId: e.id, days: [1, 2, 3, 4, 5], start: "08:00", end: "17:00", effectiveDate: e.hireDate };
    }
    return notScheduledToday.has(e.id)
      ? { employeeId: e.id, days: [2, 4], start: "08:00", end: "12:00", effectiveDate: e.hireDate }
      : { employeeId: e.id, days: [1, 3, 5], start: "13:00", end: "17:00", effectiveDate: e.hireDate };
  }),
);

export const scheduleFor = (employeeId: string, list = scheduleStore.get()): Schedule =>
  list.find((s) => s.employeeId === employeeId) ?? { employeeId, days: [1, 2, 3, 4, 5], start: "08:00", end: "17:00", effectiveDate: DEMO_TODAY };

/** The schedule in effect on a date: an upcoming schedule doesn't change earlier days. */
export function scheduleOn(employeeId: string, date: string, list = scheduleStore.get()): ScheduleLike {
  const current = scheduleFor(employeeId, list);
  if (current.effectiveDate <= date) return current;
  return current.history?.find((h) => h.effectiveDate <= date) ?? current.history?.at(-1) ?? current;
}

// ---------------------------------------------------------------------------
// Approval routing: assigned manager, or HR when the requester is the
// department head or the manager is away (SRS §2.3). Never self-approval.
// ---------------------------------------------------------------------------
const managerOf = (e: Employee) => departments.find((d) => d.id === e.departmentId)?.managerId;
const awayToday = new Set(active.filter((e) => e.attendanceToday === "leave").map((e) => e.id));

export function routeApproval(e: Employee): { assignedTo: string; note: string } {
  const manager = managerOf(e);
  // Department heads' requests go to HR.
  if (!manager || manager === e.id) return { assignedTo: "hr", note: "Department head request" };
  if (awayToday.has(manager)) return { assignedTo: "hr", note: "HR fallback — approver on leave" };
  return { assignedTo: manager, note: "Assigned manager" };
}

export interface Decision {
  by: string;
  date: string;
  reason?: string;
}

// ---------------------------------------------------------------------------
// Leave types and balances (LV-01) — proposed demo entitlements, not statutory
// ---------------------------------------------------------------------------
export interface LeaveType {
  id: string;
  name: string;
  paid: boolean;
  entitlementDays: number | null; // null = no balance tracked
  note: string;
}

export const leaveTypeStore = createStore<LeaveType[]>([
  { id: "annual", name: "Annual leave", paid: true, entitlementDays: 18, note: "Per calendar year" },
  { id: "sick", name: "Sick leave", paid: true, entitlementDays: 7, note: "Supporting document may be requested" },
  { id: "personal", name: "Personal leave", paid: true, entitlementDays: 3, note: "Family or personal matters" },
  { id: "maternity", name: "Maternity leave", paid: true, entitlementDays: 90, note: "Configured value; confirm KIT policy" },
  { id: "paternity", name: "Paternity leave", paid: true, entitlementDays: 7, note: "Configured value; confirm KIT policy" },
  { id: "unpaid", name: "Unpaid leave", paid: false, entitlementDays: null, note: "No balance; prorated by payroll" },
]);

export interface LeaveRequest {
  id: string;
  employeeId: string;
  typeId: string;
  start: string;
  end: string;
  halfDay: "am" | "pm" | null;
  days: number;
  reason: string;
  submittedDate: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  assignedTo: string; // "hr" or an employee id
  assignmentNote: string;
  decision?: Decision;
  cancellation?: Decision;
}

const holidays = () => settingsStore.get().holidays.map((h) => h.date);
const findPos = (dept: string, position: string) => active.find((e) => e.departmentId === dept && e.position === position)!;

// Auto IDs start after the hand-picked ones above (0412–0416) so no two requests share an ID.
let seq = 420;
function leave(
  e: Employee,
  typeId: string,
  start: string,
  end: string,
  status: LeaveRequest["status"],
  opts: { halfDay?: "am" | "pm"; reason?: string; submitted?: string; id?: string; decisionReason?: string } = {},
): LeaveRequest {
  const route = routeApproval(e);
  const days = countLeaveDays(start, end, Boolean(opts.halfDay), scheduleFor(e.id), holidays());
  const submitted = opts.submitted ?? addDays(start, -r.int(3, 14));
  const approver = route.assignedTo === "hr" ? personas.hr_admin.id : route.assignedTo;
  return {
    id: opts.id ?? `LV-2026-${String(++seq).padStart(4, "0")}`,
    employeeId: e.id,
    typeId,
    start,
    end,
    halfDay: opts.halfDay ?? null,
    days,
    reason: opts.reason ?? r.pick(["Family visit to the province", "Medical appointment", "Personal matters", "Rest and travel", "Wedding of a relative"]),
    submittedDate: submitted,
    status,
    assignedTo: route.assignedTo,
    assignmentNote: route.note,
    decision: status === "pending" ? undefined : { by: approver, date: addDays(submitted, 1), reason: opts.decisionReason },
  };
}

const opsManager = findPos("d5", "Operations Manager");
const onLeaveToday = active.filter((e) => e.attendanceToday === "leave" && e.id !== opsManager.id);
const todayPlans: [string, string][] = [
  ["sick", DEMO_TODAY], ["annual", addDays(DEMO_TODAY, 1)], ["personal", DEMO_TODAY],
  ["sick", DEMO_TODAY], ["annual", addDays(DEMO_TODAY, 2)], ["sick", DEMO_TODAY],
];
const d1Staff = active.filter((e) => e.departmentId === "d1" && e.employmentType === "full_time" && e.id !== personas.manager.id && e.attendanceToday === "present");
const d2Staff = active.filter((e) => e.departmentId === "d2" && e.employmentType === "full_time" && e.attendanceToday === "present" && e.position !== "Head of Department");
const historyPool = active.filter((e) => e.employmentType === "full_time" && e.attendanceToday === "present");

export const leaveStore = createStore<LeaveRequest[]>([
  // HR queue (matches the dashboard: 3 leave requests)
  leave(findPos("d2", "Head of Department"), "annual", "2026-12-29", "2026-12-30", "pending", { id: "LV-2026-0412", submitted: "2026-12-18", reason: "Family event in Siem Reap" }),
  leave(findPos("d5", "Facilities Officer"), "sick", "2026-12-22", "2026-12-22", "pending", { id: "LV-2026-0415", submitted: "2026-12-20", reason: "Fever; will provide clinic note" }),
  leave(findPos("d3", "Head of Department"), "personal", "2026-12-24", "2026-12-24", "pending", { id: "LV-2026-0416", submitted: "2026-12-20", halfDay: "pm", reason: "School meeting for child" }),
  // Assigned to managers (visible to HR, decided by the manager)
  leave(d1Staff[2], "annual", "2027-01-04", "2027-01-05", "pending", { submitted: "2026-12-19" }),
  leave(d1Staff[7], "personal", "2026-12-23", "2026-12-23", "pending", { submitted: "2026-12-20" }),
  leave(d2Staff[1], "annual", "2027-01-11", "2027-01-13", "pending", { submitted: "2026-12-17" }),
  // The HR administrator's own request — routed to the Director, never self-approved
  leave(personas.hr_admin, "annual", "2027-01-05", "2027-01-06", "pending", { submitted: "2026-12-19", reason: "Year-start family trip" }),
  // Approved leave covering today (7 people on leave)
  leave(opsManager, "annual", "2026-12-18", "2026-12-23", "approved", { submitted: "2026-12-01", reason: "Annual family travel" }),
  ...onLeaveToday.map((e, i) => leave(e, todayPlans[i][0], DEMO_TODAY, todayPlans[i][1], "approved", { submitted: addDays(DEMO_TODAY, -(2 + i)) })),
  // Approved future leave (can be cancelled with a reason, LV-06)
  leave(d1Staff[4], "annual", "2026-12-28", "2026-12-31", "approved", { submitted: "2026-12-10" }),
  // History
  ...Array.from({ length: 12 }, (_, i) => {
    const start = addDays("2026-10-05", i * 6);
    const end = weekday(start) <= 4 && i % 3 === 0 ? addDays(start, 1) : start;
    return leave(historyPool[(i * 7) % historyPool.length], i % 4 === 1 ? "sick" : "annual", start, end, "approved");
  }),
  leave(historyPool[11], "annual", "2026-11-16", "2026-11-20", "rejected", { decisionReason: "Exam week; please choose dates after 27 November" }),
  leave(historyPool[23], "personal", "2026-12-02", "2026-12-02", "rejected", { decisionReason: "Overlaps an approved department event" }),
]);

export interface LeaveBalance {
  employeeId: string;
  typeId: string;
  entitled: number;
  used: number;
  adjustments: { date: string; days: number; reason: string; by: string }[];
}

function seedBalances(): LeaveBalance[] {
  // Seed "used" from approved requests plus earlier usage this year.
  const usage = new Map<string, number>();
  for (const l of leaveStore.get()) if (l.status === "approved") usage.set(`${l.employeeId}|${l.typeId}`, (usage.get(`${l.employeeId}|${l.typeId}`) ?? 0) + l.days);
  return active.flatMap((e) =>
    leaveTypeStore
      .get()
      .filter((t) => t.entitlementDays !== null && (t.id === "annual" || t.id === "sick" || t.id === "personal"))
      .map((t) => {
        const prior = t.id === "annual" ? r.int(2, 9) : t.id === "sick" ? r.int(0, 3) : r.int(0, 1);
        const entitled = e.employmentType === "part_time" && t.id === "annual" ? 9 : t.entitlementDays!;
        return { employeeId: e.id, typeId: t.id, entitled, used: Math.min(entitled, prior + (usage.get(`${e.id}|${t.id}`) ?? 0)), adjustments: [] };
      }),
  );
}
export const balanceStore = createStore<LeaveBalance[]>(seedBalances());

// ---------------------------------------------------------------------------
// Overtime (ATT-06): only approved hours become payroll-eligible
// ---------------------------------------------------------------------------
export interface OvertimeRequest {
  id: string;
  employeeId: string;
  date: string;
  hours: number;
  reason: string;
  submittedDate: string;
  status: "pending" | "approved" | "rejected";
  assignedTo: string;
  assignmentNote: string;
  decision?: Decision;
}

// Starts after the hand-picked IDs (0098, 0099).
let otSeq = 100;
function overtime(e: Employee, date: string, hours: number, reason: string, status: OvertimeRequest["status"], id?: string, decisionReason?: string): OvertimeRequest {
  const route = routeApproval(e);
  return {
    id: id ?? `OT-2026-${String(++otSeq).padStart(4, "0")}`,
    employeeId: e.id,
    date,
    hours,
    reason,
    submittedDate: addDays(date, 1),
    status,
    assignedTo: route.assignedTo,
    assignmentNote: route.note,
    decision: status === "pending" ? undefined : { by: route.assignedTo === "hr" ? personas.hr_admin.id : route.assignedTo, date: addDays(date, 2), reason: decisionReason },
  };
}

export const overtimeStore = createStore<OvertimeRequest[]>([
  overtime(findPos("d5", "Maintenance Technician"), "2026-12-19", 3, "Generator repair after power cut", "pending", "OT-2026-0098"),
  overtime(findPos("d5", "Security Officer"), "2026-12-20", 4, "Graduation event security", "pending", "OT-2026-0099"),
  overtime(findPos("d1", "Lab Technician"), "2026-12-17", 2, "Lab setup for final exams", "pending"),
  overtime(findPos("d2", "Program Assistant"), "2026-12-18", 1.5, "Exam paper preparation", "pending"),
  overtime(findPos("d1", "Systems Administrator"), "2026-12-12", 4, "Server maintenance window", "approved"),
  overtime(findPos("d3", "Registrar Officer"), "2026-12-05", 3, "Enrollment data deadline", "approved"),
  overtime(findPos("d4", "Admissions Officer"), "2026-11-28", 2.5, "Open day registrations", "approved"),
  overtime(findPos("d5", "Transport Coordinator"), "2026-11-21", 3, "Field trip transport", "approved"),
  overtime(findPos("d1", "IT Support Officer"), "2026-11-14", 2, "Network upgrade support", "approved"),
  overtime(findPos("d4", "Receptionist"), "2026-11-07", 1, "Visitor reception after hours", "rejected", undefined, "Covered by the scheduled evening shift"),
]);

// ---------------------------------------------------------------------------
// Attendance records (ATT-02..05)
// ---------------------------------------------------------------------------
export interface AttendanceCorrection {
  date: string;
  by: string;
  reason: string;
  from: { checkIn: string | null; checkOut: string | null };
  to: { checkIn: string | null; checkOut: string | null };
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  status: "present" | "absent" | "leave" | "holiday";
  checkIn: string | null;
  checkOut: string | null;
  corrections: AttendanceCorrection[];
}

export const ATTENDANCE_DATES = ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", DEMO_TODAY];

function onApprovedLeave(employeeId: string, date: string) {
  return leaveStore.get().some((l) => l.employeeId === employeeId && l.status === "approved" && l.start <= date && date <= l.end);
}

const records: AttendanceRecord[] = [];
for (const date of ATTENDANCE_DATES) {
  for (const e of active) {
    if (e.hireDate > date) continue;
    const s = scheduleFor(e.id);
    if (!s.days.includes(weekday(date))) continue;
    const id = `${e.id}-${date}`;
    const start = toMinutes(s.start);
    const end = toMinutes(s.end);
    if (date === DEMO_TODAY) {
      if (e.attendanceToday === "absent") records.push({ id, employeeId: e.id, date, status: "absent", checkIn: null, checkOut: null, corrections: [] });
      else if (e.attendanceToday === "leave") records.push({ id, employeeId: e.id, date, status: "leave", checkIn: null, checkOut: null, corrections: [] });
      else records.push({ id, employeeId: e.id, date, status: "present", checkIn: fromMinutes(start + r.int(-15, r.chance(0.12) ? 30 : 8)), checkOut: null, corrections: [] });
      continue;
    }
    if (onApprovedLeave(e.id, date)) {
      records.push({ id, employeeId: e.id, date, status: "leave", checkIn: null, checkOut: null, corrections: [] });
    } else if (r.chance(0.02)) {
      records.push({ id, employeeId: e.id, date, status: "absent", checkIn: null, checkOut: null, corrections: [] });
    } else {
      const checkIn = fromMinutes(start + r.int(-15, r.chance(0.1) ? 35 : 8));
      const checkOut = r.chance(0.025) ? null : fromMinutes(end + r.int(r.chance(0.05) ? -60 : -5, 45));
      records.push({ id, employeeId: e.id, date, status: "present", checkIn, checkOut, corrections: [] });
    }
  }
}
export const attendanceStore = createStore<AttendanceRecord[]>(records);

export const datesInRange = eachDate;
