import { describe, expect, it } from "vitest";
import type { Employee } from "@/lib/types";
import { decisionRight } from "./rules";

const person = (id: string) => ({ id }) as Employee;

describe("decisionRight", () => {
  it("never lets someone decide their own request, even HR", () => {
    expect(decisionRight({ assignedTo: "hr", employeeId: "STF-0001" }, { role: "hr_admin", person: person("STF-0001") }).allowed).toBe(false);
  });
  it("lets HR decide requests routed to HR", () => {
    expect(decisionRight({ assignedTo: "hr", employeeId: "STF-0005" }, { role: "hr_admin", person: person("STF-0001") }).allowed).toBe(true);
  });
  it("lets the assigned manager decide, but not other managers", () => {
    const req = { assignedTo: "STF-0003", employeeId: "STF-0040" };
    expect(decisionRight(req, { role: "manager", person: person("STF-0003") }).allowed).toBe(true);
    expect(decisionRight(req, { role: "manager", person: person("STF-0004") }).allowed).toBe(false);
  });
  it("does not let a manager decide HR-routed requests", () => {
    expect(decisionRight({ assignedTo: "hr", employeeId: "STF-0040" }, { role: "manager", person: person("STF-0003") }).allowed).toBe(false);
  });
});
