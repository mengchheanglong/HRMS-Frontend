import { computed, Injectable } from "@angular/core";
import { formatDate } from "@/lib/format";
import { formatDays } from "@/lib/time";
import type { Employee, PendingRequest, RoleId } from "@/lib/types";
import { documentRequestStore } from "@/mocks/people-ops";
import { leaveStore, leaveTypeStore, overtimeStore } from "@/mocks/time";

/**
 * Who may decide a request (SRS §2.3, LV-05, ATT-06). Mirrors server rules for
 * the prototype only: the assigned approver decides, HR handles requests
 * routed to HR, and nobody may approve their own request.
 */
export function decisionRight(
  request: { assignedTo: string; employeeId: string },
  user: { role: RoleId; person: Employee },
): { allowed: boolean; reason?: string } {
  if (request.employeeId === user.person.id) return { allowed: false, reason: "You can't decide your own request." };
  if (user.role === "hr_admin" && request.assignedTo === "hr") return { allowed: true };
  if (request.assignedTo === user.person.id) return { allowed: true };
  return { allowed: false, reason: "Assigned to another approver." };
}

/** Pending requests in the HR queue, used by the dashboard. */
@Injectable({ providedIn: "root" })
export class HrQueue {
  readonly items = computed<PendingRequest[]>(() => {
    const types = leaveTypeStore.state();
    const typeName = (id: string) => types.find((t) => t.id === id)?.name ?? id;
    return [
      ...leaveStore
        .state()
        .filter((l) => l.status === "pending" && l.assignedTo === "hr")
        .map((l) => ({
          id: l.id,
          kind: "leave" as const,
          employeeId: l.employeeId,
          summary: `${typeName(l.typeId)} · ${formatDays(l.days)} · ${l.start === l.end ? formatDate(l.start) : `${formatDate(l.start, "dayMonth")} – ${formatDate(l.end)}`}`,
          submittedDate: l.submittedDate,
          assignment: l.assignmentNote,
          href: "/time/leave",
        })),
      ...overtimeStore
        .state()
        .filter((o) => o.status === "pending" && o.assignedTo === "hr")
        .map((o) => ({
          id: o.id,
          kind: "overtime" as const,
          employeeId: o.employeeId,
          summary: `Overtime · ${o.hours.toFixed(1)} h · ${formatDate(o.date)} · ${o.reason.toLowerCase()}`,
          submittedDate: o.submittedDate,
          assignment: o.assignmentNote,
          href: "/time/overtime",
        })),
      ...documentRequestStore
        .state()
        .filter((d) => d.status === "pending")
        .map((d) => ({
          id: d.id,
          kind: "document" as const,
          employeeId: d.employeeId,
          summary: d.type,
          submittedDate: d.submittedDate,
          assignment: "HR document request",
          href: "/people/document-requests",
        })),
    ];
  });
}
