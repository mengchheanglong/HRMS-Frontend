import { Injectable } from '@angular/core';
import { MatDateFormats, NativeDateAdapter } from '@angular/material/core';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Converts an API date to a calendar date at local midnight, so the day never shifts. */
export function fromIsoDate(value: string | null | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  return match ? calendarDate(+match[1], +match[2], +match[3]) : null;
}

/** Converts a picked date to the API format, using the day the user saw. */
export function toIsoDate(value: Date | null | undefined): string | null {
  if (!value || Number.isNaN(value.getTime())) {
    return null;
  }
  const pad = (part: number, length = 2) => String(part).padStart(length, '0');
  return `${pad(value.getFullYear(), 4)}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

/** Formats an API date as "15 Jan 2027". */
export function formatIsoDate(value: string | null | undefined): string | null {
  const date = fromIsoDate(value);
  return date ? `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}` : null;
}

/** Today in Phnom Penh as YYYY-MM-DD, whatever the browser's time zone. */
export function todayInPhnomPenh(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Phnom_Penh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function calendarDate(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month - 1, day);
  return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/** Understands 15 Jan 2027, 15/01/2027 (day first) and 2027-01-15 when typed. */
@Injectable()
export class HrmsDateAdapter extends NativeDateAdapter {
  override parse(value: unknown): Date | null {
    const text = typeof value === 'string' ? value.trim() : '';
    if (!text) {
      return null;
    }
    const numeric = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text);
    const named = /^(\d{1,2})\s+([a-z]{3})[a-z]*\s+(\d{4})$/i.exec(text);
    const date =
      fromIsoDate(text) ??
      (numeric ? calendarDate(+numeric[3], +numeric[2], +numeric[1]) : null) ??
      (named ? calendarDate(+named[3], monthNumber(named[2]), +named[1]) : null);
    return date ?? this.invalid();
  }

  override format(date: Date, displayFormat: unknown): string {
    return displayFormat === 'date'
      ? (formatIsoDate(toIsoDate(date)) ?? '')
      : super.format(date, displayFormat as object);
  }

  override getFirstDayOfWeek(): number {
    return 1;
  }
}

function monthNumber(name: string): number {
  return MONTHS.findIndex((month) => month.toLowerCase() === name.toLowerCase()) + 1;
}

export const HRMS_DATE_FORMATS: MatDateFormats = {
  parse: { dateInput: null },
  display: {
    dateInput: 'date',
    monthYearLabel: { year: 'numeric', month: 'short' },
    dateA11yLabel: { year: 'numeric', month: 'long', day: 'numeric' },
    monthYearA11yLabel: { year: 'numeric', month: 'long' },
  },
};
