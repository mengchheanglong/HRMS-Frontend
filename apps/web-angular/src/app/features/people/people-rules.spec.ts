import { describe, expect, it } from "vitest";
import type { Contract } from "@/lib/types";
import { canApplyMovement, contractStartError, selfInvolved } from "./people-rules";

const fixed: Contract = { id: "c1", type: "fixed_term", startDate: "2026-01-05", endDate: "2027-01-04", terms: "Full-time", status: "active" };
const permanent: Contract = { ...fixed, type: "permanent", endDate: null };

describe("contractStartError (CON-04)", () => {
  it("allows any start when there is no active contract", () => {
    expect(contractStartError(undefined, "2026-12-01", false)).toBeNull();
  });
  it("rejects a renewal that starts on or before the current end date", () => {
    expect(contractStartError(fixed, "2027-01-04", false)).toMatch(/Overlaps/);
    expect(contractStartError(fixed, "2026-12-30", false)).toMatch(/Overlaps/);
  });
  it("allows a renewal that starts the day after the current end date", () => {
    expect(contractStartError(fixed, "2027-01-05", false)).toBeNull();
  });
  it("requires Replace when the current contract is permanent", () => {
    expect(contractStartError(permanent, "2030-01-01", false)).toMatch(/no end date/);
    expect(contractStartError(permanent, "2030-01-01", true)).toBeNull();
  });
  it("requires a replacement to start after the current start date", () => {
    expect(contractStartError(fixed, "2026-01-05", true)).toMatch(/after the current contract's start/);
    expect(contractStartError(fixed, "2026-06-01", true)).toBeNull();
  });
});

describe("selfInvolved (no self-approval)", () => {
  const req = { employeeId: "STF-0002", requestedBy: "STF-0010" };
  it("blocks the subject and the requester", () => {
    expect(selfInvolved(req, "STF-0002")).toBe(true);
    expect(selfInvolved(req, "STF-0010")).toBe(true);
  });
  it("allows an uninvolved approver", () => {
    expect(selfInvolved(req, "STF-0001")).toBe(false);
  });
});

describe("canApplyMovement (PROM-03)", () => {
  it("applies only approved requests on or after the effective date", () => {
    expect(canApplyMovement({ status: "approved", effectiveDate: "2026-12-21" }, "2026-12-21")).toBe(true);
    expect(canApplyMovement({ status: "approved", effectiveDate: "2027-01-01" }, "2026-12-21")).toBe(false);
    expect(canApplyMovement({ status: "applied", effectiveDate: "2026-12-01" }, "2026-12-21")).toBe(false);
    expect(canApplyMovement({ status: "pending", effectiveDate: "2026-12-01" }, "2026-12-21")).toBe(false);
  });
});
