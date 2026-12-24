import { fromIsoDate, todayInPhnomPenh } from '../../../shared/utils/dates';
import { DocumentRequestResponse } from '../models/selfservice.model';

/** Calendar days from one API date to another. Rounding absorbs a clock change. */
export function daysBetween(from: string, to: string): number {
  const start = fromIsoDate(from);
  const end = fromIsoDate(to);
  return start && end ? Math.round((end.getTime() - start.getTime()) / 86_400_000) : 0;
}

export function dayCount(days: number): string {
  return days === 1 ? '1 day' : `${days} days`;
}

/** How long an open request has waited for HR. Null once HR has nothing left to do. */
export function waitingTime(
  request: Pick<DocumentRequestResponse, 'status' | 'createdAt'>,
  today = todayInPhnomPenh(),
): string | null {
  if (request.status !== 'PENDING' && request.status !== 'APPROVED') {
    return null;
  }
  const days = daysBetween(todayInPhnomPenh(new Date(request.createdAt)), today);
  return days > 0 ? dayCount(days) : 'Since today';
}
