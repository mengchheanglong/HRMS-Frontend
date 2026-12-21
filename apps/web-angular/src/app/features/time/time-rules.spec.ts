import { describe, expect, it } from "vitest";
import type { LeaveRequest, LeaveType } from "@/mocks/time";
import { availableDays, validateCorrection, validateLeave, validateOvertime, validateSchedule, weeklyHours } from "./time-rules";

const annual: LeaveType = { id: "annual", name: "Annual leave", paid: true, entitlementDays: 18, note: "" };
const unpaid: LeaveType = { id: "unpaid", name: "Unpaid leave", paid: false, entitlementDays: null, note: "" };
const fullTime = { days: [1, 2, 3, 4, 5], start: "08:00", end: "17:00" };
const partTime = { days: [2, 4], start: "08:00", end: "12:00" };
const req = (over: Partial<LeaveRequest>): LeaveRequest => ({
  id: "LV-1", employeeId: "E1", typeId: "annual", start: "2027-01-11", end: "2027-01-12", halfDay: null, days: 2, reason: "x",
  submittedDate: "2026-12-01", status: "pending", assignedTo: "hr", assignmentNote: "", ...over,
});
const draft = { employeeId: "E1", typeId: "annual", start: "2027-01-04", end: "2027-01-08", halfDay: null, reason: "Family trip" } as const;
const ctx = (over: Partial<Parameters<typeof validateLeave>[1]> = {}) => ({
  requests: [], type: annual, balance: { employeeId: "E1", typeId: "annual", entitled: 18, used: 0, adjustments: [] }, schedule: fullTime, holidays: [], ...over,
});

describe("validateLeave — day count (LV-03, QA-07)", () => {
  it("counts only scheduled workdays across a weekend", () => {
    // Fri 1 Jan 2027 to Tue 5 Jan 2027: Fri, Mon, Tue
    expect(validateLeave({ ...draft, start: "2027-01-01", end: "2027-01-05" }, ctx()).days).toBe(3);
  });
  it("excludes configured holidays", () => {
    expect(validateLeave({ ...draft, start: "2027-01-01", end: "2027-01-05" }, ctx({ holidays: ["2027-01-01"] })).days).toBe(2);
  });
  it("counts a half day as 0.5 and only on a single date", () => {
    expect(validateLeave({ ...draft, start: "2027-01-04", end: "2027-01-04", halfDay: "am" }, ctx()).days).toBe(0.5);
    expect(validateLeave({ ...draft, halfDay: "am" }, ctx()).errors["halfDay"]).toBeDefined();
  });
  it("uses a part-time schedule (Tue/Thu only)", () => {
    expect(validateLeave(draft, ctx({ schedule: partTime })).days).toBe(2);
  });
  it("rejects dates with no scheduled workdays", () => {
    expect(validateLeave({ ...draft, start: "2027-01-09", end: "2027-01-10" }, ctx()).errors["end"]).toMatch(/no scheduled workdays/);
  });
  it("rejects an end date before the start date", () => {
    expect(validateLeave({ ...draft, start: "2027-01-08", end: "2027-01-04" }, ctx()).errors["end"]).toMatch(/before/);
  });
});

describe("validateLeave — overlap and balance (LV-04, QA-07)", () => {
  it("rejects overlap with a pending or approved request", () => {
    expect(validateLeave(draft, ctx({ requests: [req({ start: "2027-01-08", end: "2027-01-08" })] })).errors["start"]).toMatch(/Overlaps LV-1/);
    expect(validateLeave(draft, ctx({ requests: [req({ start: "2027-01-08", end: "2027-01-08", status: "approved" })] })).errors["start"]).toBeDefined();
  });
  it("ignores rejected and cancelled requests", () => {
    const requests = [req({ start: "2027-01-05", end: "2027-01-05", status: "rejected" }), req({ id: "LV-2", start: "2027-01-06", end: "2027-01-06", status: "cancelled" })];
    expect(validateLeave(draft, ctx({ requests })).errors["start"]).toBeUndefined();
  });
  it("allows a morning and an afternoon half day on the same date", () => {
    const requests = [req({ start: "2027-01-04", end: "2027-01-04", halfDay: "am", days: 0.5 })];
    expect(validateLeave({ ...draft, end: "2027-01-04", halfDay: "pm" }, ctx({ requests })).errors["start"]).toBeUndefined();
    expect(validateLeave({ ...draft, end: "2027-01-04", halfDay: "am" }, ctx({ requests })).errors["start"]).toBeDefined();
  });
  it("rejects a paid request above the balance left after pending reservations", () => {
    const balance = { employeeId: "E1", typeId: "annual", entitled: 18, used: 12, adjustments: [] };
    const requests = [req({ start: "2027-02-01", end: "2027-02-02", days: 2 })]; // 2 days reserved → 4 left
    expect(validateLeave(draft, ctx({ balance, requests })).errors["typeId"]).toMatch(/Only 4/);
    expect(validateLeave({ ...draft, end: "2027-01-07" }, ctx({ balance, requests })).errors["typeId"]).toBeUndefined();
  });
  it("does not check a balance for unpaid leave", () => {
    const balance = { employeeId: "E1", typeId: "unpaid", entitled: 0, used: 0, adjustments: [] };
    expect(validateLeave({ ...draft, typeId: "unpaid" }, ctx({ type: unpaid, balance })).errors["typeId"]).toBeUndefined();
  });
  it("includes HR adjustments in the available balance", () => {
    expect(availableDays({ entitled: 18, used: 10, adjustments: [{ date: "", days: 2, reason: "", by: "" }] }, 3)).toBe(7);
  });
});

describe("validateOvertime (ATT-06)", () => {
  const today = "2026-12-21";
  const base = { employeeId: "E1", date: "2026-12-19", hours: 3, reason: "Generator repair" };
  it("accepts a worked date with quarter-hour hours", () => {
    expect(validateOvertime({ ...base, hours: 2.75 }, { requests: [], today })).toEqual({});
  });
  it("rejects future dates, zero, too many or odd fractions of hours", () => {
    expect(validateOvertime({ ...base, date: "2026-12-22" }, { requests: [], today })["date"]).toBeDefined();
    expect(validateOvertime({ ...base, hours: 0 }, { requests: [], today })["hours"]).toBeDefined();
    expect(validateOvertime({ ...base, hours: 13 }, { requests: [], today })["hours"]).toBeDefined();
    expect(validateOvertime({ ...base, hours: 1.1 }, { requests: [], today })["hours"]).toBeDefined();
  });
  it("rejects a second request for the same date unless the first was rejected", () => {
    const existing = { id: "OT-1", ...base, submittedDate: today, status: "pending" as const, assignedTo: "hr", assignmentNote: "" };
    expect(validateOvertime(base, { requests: [existing], today })["date"]).toMatch(/already/);
    expect(validateOvertime(base, { requests: [{ ...existing, status: "rejected" }], today })["date"]).toBeUndefined();
  });
});

describe("validateSchedule (ATT-01)", () => {
  it("accepts a part-time same-day schedule", () => {
    expect(validateSchedule({ days: [2, 4], start: "13:00", end: "17:00", effectiveDate: "2027-01-04" })).toEqual({});
    expect(weeklyHours(partTime)).toBe(8);
  });
  it("rejects no workdays and overnight times", () => {
    const e = validateSchedule({ days: [], start: "22:00", end: "06:00", effectiveDate: "2027-01-04" });
    expect(e["days"]).toBeDefined();
    expect(e["end"]).toMatch(/same day/);
  });
});

describe("validateCorrection (ATT-05)", () => {
  const original = { checkIn: "08:05", checkOut: null };
  it("requires a reason and a real change", () => {
    expect(validateCorrection(original, { checkIn: "08:05", checkOut: null, reason: "" })).toMatchObject({ checkIn: expect.any(String), reason: expect.any(String) });
  });
  it("rejects check-out before check-in, or check-out alone", () => {
    expect(validateCorrection(original, { checkIn: "08:05", checkOut: "07:00", reason: "Forgot to check out" })["checkOut"]).toBeDefined();
    expect(validateCorrection(original, { checkIn: null, checkOut: "17:00", reason: "Forgot to check out" })["checkIn"]).toBeDefined();
  });
  it("accepts a missing check-out fix", () => {
    expect(validateCorrection(original, { checkIn: "08:05", checkOut: "17:02", reason: "Forgot to check out; confirmed by manager" })).toEqual({});
  });
});

describe("seed data", () => {
  it("has unique request IDs", async () => {
    const { leaveStore, overtimeStore } = await import("@/mocks/time");
    const ids = [...leaveStore.get().map((l) => l.id), ...overtimeStore.get().map((o) => o.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("scheduleOn", () => {
  it("uses the previous schedule before an upcoming one takes effect", async () => {
    const { scheduleOn } = await import("@/mocks/time");
    const list = [{ employeeId: "E1", days: [1, 3], start: "13:00", end: "17:30", effectiveDate: "2027-01-04",
      history: [{ days: [1, 3, 5], start: "13:00", end: "17:00", effectiveDate: "2026-04-01", replacedBy: "HR", replacedOn: "2026-12-21" }] }];
    expect(scheduleOn("E1", "2026-12-18", list).days).toEqual([1, 3, 5]);
    expect(scheduleOn("E1", "2027-01-04", list).days).toEqual([1, 3]);
  });
});
