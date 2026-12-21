/** Benefit types and enrollments (BEN-01..04). Providers and references are fictional. */
import { addDays } from "@/lib/time";
import { employees } from "./fixtures";
import { seeded } from "./random";
import { createStore } from "./store";

const r = seeded(9090);
const active = employees.filter((e) => e.status === "active");

export interface BenefitType {
  id: string;
  name: string;
  category: "insurance" | "allowance" | "other";
  eligibility: string;
  /** Machine-checkable rule used to validate enrollment. */
  rule: { employmentType?: "full_time" | "part_time"; category?: "academic" | "non_academic"; minServiceMonths?: number };
  provider?: string;
  /** Allowance amounts live in payroll configuration (BEN-04), never here. */
  payrollLinked: boolean;
  status: "active" | "retired";
}

export const benefitTypeStore = createStore<BenefitType[]>([
  { id: "bt-health", name: "Group health insurance", category: "insurance", eligibility: "Full-time staff after 3 months of service", rule: { employmentType: "full_time", minServiceMonths: 3 }, provider: "Fictional Health Insurer Co.", payrollLinked: false, status: "active" },
  { id: "bt-accident", name: "Accident insurance", category: "insurance", eligibility: "All active staff", rule: {}, provider: "Fictional Mutual Assurance", payrollLinked: false, status: "active" },
  { id: "bt-transport", name: "Transport allowance", category: "allowance", eligibility: "Full-time non-academic staff", rule: { employmentType: "full_time", category: "non_academic" }, payrollLinked: true, status: "active" },
  { id: "bt-housing", name: "On-campus housing", category: "other", eligibility: "Full-time staff, subject to availability", rule: { employmentType: "full_time" }, payrollLinked: false, status: "active" },
  { id: "bt-pd", name: "Professional development fund", category: "allowance", eligibility: "Full-time academic staff", rule: { employmentType: "full_time", category: "academic" }, payrollLinked: true, status: "active" },
]);

export interface Enrollment {
  id: string;
  employeeId: string;
  benefitTypeId: string;
  startDate: string;
  endDate: string | null;
  reference: string | null; // insurance policy / member reference
  status: "active" | "ended";
  note?: string;
}

let seq = 0;
const enrollments: Enrollment[] = [];
for (const e of active) {
  for (const t of benefitTypeStore.get()) {
    const ok =
      (!t.rule.employmentType || t.rule.employmentType === e.employmentType) &&
      (!t.rule.category || t.rule.category === e.category);
    if (!ok) continue;
    if (t.id === "bt-housing" && !r.chance(0.25)) continue;
    if (t.id === "bt-health" && e.hireDate > "2026-09-21") continue;
    const start = e.hireDate > "2024-01-01" ? addDays(e.hireDate, t.id === "bt-health" ? 92 : 0) : "2024-01-01";
    enrollments.push({
      id: `EN-${++seq}`,
      employeeId: e.id,
      benefitTypeId: t.id,
      startDate: start,
      endDate: null,
      reference: t.category === "insurance" ? `${t.id === "bt-health" ? "HLT" : "ACC"}-${String(10000 + seq)}` : null,
      status: "active",
    });
  }
}
// Some history: ended housing enrollments.
active.slice(3, 6).forEach((e) =>
  enrollments.push({ id: `EN-${++seq}`, employeeId: e.id, benefitTypeId: "bt-housing", startDate: "2024-08-01", endDate: "2025-07-31", reference: null, status: "ended", note: "Moved off campus" }),
);

export const enrollmentStore = createStore<Enrollment[]>(enrollments);
