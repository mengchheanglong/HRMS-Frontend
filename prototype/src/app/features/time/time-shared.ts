import { formatDate, fullName } from "@/lib/format";
import type { Employee } from "@/lib/types";
import type { Decision } from "@/mocks/time";
import type { TimelineItem } from "@/ui/detail-list";
import { MockApiError } from "@/mocks/store";
import type { ToastService } from "@/ui/toast";
import { ValidationFailed } from "./time-actions";

export function dateRange(start: string, end: string, halfDay?: "am" | "pm" | null) {
  const half = halfDay === "am" ? " · morning" : halfDay === "pm" ? " · afternoon" : "";
  if (start === end) return formatDate(start) + half;
  return `${formatDate(start, "dayMonth")} – ${formatDate(end)}`;
}

export function approverLabel(assignedTo: string, lookup: (id: string) => Employee | undefined) {
  if (assignedTo === "hr") return "HR";
  const p = lookup(assignedTo);
  return p ? fullName(p) : assignedTo;
}

/** Submitted → decision → cancellation, newest first. */
export function requestHistory(
  r: { submittedDate: string; status: string; decision?: Decision; cancellation?: Decision },
  nameOf: (id: string) => string,
): TimelineItem[] {
  const items: TimelineItem[] = [];
  if (r.cancellation) items.push({ key: "cancel", date: r.cancellation.date, title: "Cancelled", detail: [nameOf(r.cancellation.by), r.cancellation.reason].filter(Boolean).join(" · "), current: true });
  if (r.decision)
    items.push({
      key: "decision",
      date: r.decision.date,
      title: r.status === "rejected" ? "Rejected" : "Approved",
      detail: [nameOf(r.decision.by), r.decision.reason].filter(Boolean).join(" · "),
      current: !r.cancellation,
    });
  items.push({ key: "submitted", date: r.submittedDate, title: "Submitted", current: !r.decision && !r.cancellation });
  return items;
}

/** Runs a simulated API call and reports MockApiError messages as toasts. Returns false on failure. */
export function attempt(toast: ToastService, fn: () => void, success?: string, description?: string): boolean {
  try {
    fn();
    if (success) toast.success(success, description ? { description } : undefined);
    return true;
  } catch (e) {
    if (e instanceof ValidationFailed) throw e;
    toast.error(e instanceof MockApiError ? e.message : "Something went wrong. Try again.");
    return false;
  }
}
