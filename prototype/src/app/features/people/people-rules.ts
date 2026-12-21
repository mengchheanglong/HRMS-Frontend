import { formatDate } from "@/lib/format";
import type { Contract } from "@/lib/types";

/**
 * CON-04: a new contract may not overlap the current active one unless it
 * replaces it, and a replacement must start after the current start date.
 * Returns an error message, or null when the dates are allowed.
 * The real API must enforce the same rule.
 */
export function contractStartError(current: Contract | undefined, start: string, replace: boolean): string | null {
  if (!current) return null;
  if (!replace && (!current.endDate || start <= current.endDate)) {
    return current.endDate
      ? `Overlaps the current contract, which ends ${formatDate(current.endDate)}. Start after that date, or choose "Replace".`
      : `The current permanent contract has no end date. Choose "Replace" to end it before the new start date.`;
  }
  if (replace && start <= current.startDate) return "A replacement must start after the current contract's start date";
  return null;
}

/** No self-approval: whoever submitted a request, or is its subject, can't decide it. */
export function selfInvolved(request: { employeeId: string; requestedBy: string }, personId: string): boolean {
  return request.employeeId === personId || request.requestedBy === personId;
}

/** PROM-03: an approved change is applied once, on or after its effective date. */
export function canApplyMovement(request: { status: string; effectiveDate: string }, today: string): boolean {
  return request.status === "approved" && request.effectiveDate <= today;
}
