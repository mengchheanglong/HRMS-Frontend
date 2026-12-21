/**
 * Pure time and leave calculations. In production these run on the server
 * (ATT-03, LV-03); they live here so the prototype behaves like the spec.
 */

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** ISO weekday: 1 = Monday … 7 = Sunday. */
export function weekday(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function eachDate(start: string, end: string) {
  const out: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export const fromMinutes = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

export function formatDuration(mins: number | null) {
  if (mins === null) return "—";
  return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, "0")}m`;
}

export function formatDays(days: number) {
  return `${days % 1 === 0 ? days : days.toFixed(1)} ${days === 1 ? "day" : "days"}`;
}

export interface ScheduleLike {
  days: number[];
  start: string;
  end: string;
}

/**
 * Counts leave against the employee's schedule (LV-03): only scheduled
 * workdays, excluding configured holidays. A half day counts 0.5 and is only
 * valid for a single scheduled day.
 */
export function countLeaveDays(start: string, end: string, halfDay: boolean, schedule: ScheduleLike, holidays: string[]) {
  if (end < start) return 0;
  const days = eachDate(start, end).filter((d) => schedule.days.includes(weekday(d)) && !holidays.includes(d)).length;
  if (halfDay) return days === 1 ? 0.5 : days;
  return days;
}

export interface AttendanceFlags {
  late: boolean;
  earlyDeparture: boolean;
  missingCheckout: boolean;
  durationMinutes: number | null;
}

/** Duration, late arrival and early departure against the schedule (ATT-03/04). */
export function attendanceFlags(
  record: { date: string; checkIn: string | null; checkOut: string | null },
  schedule: ScheduleLike,
  today: string,
  graceMinutes: number,
): AttendanceFlags {
  const { checkIn, checkOut } = record;
  const durationMinutes = checkIn && checkOut ? Math.max(0, toMinutes(checkOut) - toMinutes(checkIn)) : null;
  return {
    late: Boolean(checkIn && toMinutes(checkIn) > toMinutes(schedule.start) + graceMinutes),
    earlyDeparture: Boolean(checkOut && toMinutes(checkOut) < toMinutes(schedule.end) - graceMinutes),
    // Today's open check-ins are still in progress, not missing.
    missingCheckout: Boolean(checkIn && !checkOut && record.date < today),
    durationMinutes,
  };
}

export function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return aStart <= bEnd && bStart <= aEnd;
}
