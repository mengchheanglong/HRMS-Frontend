import type { Employee, EmploymentType, StaffCategory } from "./types";

/** Local HR dates are presented for Asia/Phnom_Penh (SRS §4.1). */
export const HR_TIMEZONE = "Asia/Phnom_Penh";

const dateFormatters = {
  short: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }),
  long: new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
  dayMonth: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
};

/**
 * Formats an ISO calendar date (YYYY-MM-DD). Calendar dates carry no time, so
 * they are formatted as UTC to keep the same day regardless of browser zone.
 */
export function formatDate(iso: string | null | undefined, style: keyof typeof dateFormatters = "short") {
  if (!iso) return "—";
  return dateFormatters[style].format(new Date(`${iso}T00:00:00Z`));
}

export function daysBetween(fromIso: string, toIso: string) {
  const ms = Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function yearsOfService(hireDate: string, today: string) {
  const days = daysBetween(hireDate, today);
  const years = Math.floor(days / 365.25);
  if (years < 1) {
    const months = Math.max(0, Math.floor(days / 30.44));
    return `${months} mo`;
  }
  return `${years} yr${years === 1 ? "" : "s"}`;
}

export const fullName = (e: Pick<Employee, "firstName" | "lastName">) => `${e.firstName} ${e.lastName}`;

export const initials = (e: Pick<Employee, "firstName" | "lastName">) =>
  `${e.firstName[0] ?? ""}${e.lastName[0] ?? ""}`.toUpperCase();

export const categoryLabel: Record<StaffCategory, string> = {
  academic: "Academic",
  non_academic: "Non-academic",
};

export const employmentTypeLabel: Record<EmploymentType, string> = {
  full_time: "Full-time",
  part_time: "Part-time",
};
