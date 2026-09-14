import { describe, expect, it } from "vitest";
import {
  computeActivationCount,
  computeDailySignups,
  computeMedianReviewLatencyHours,
  computeNorthStar,
  computeOrdersByStatus,
  computeRepeatRoomRate,
  computeRoomAdoption,
  computeSharesCreated,
  lastDaysWindow,
} from "./metrics";
import { FUNNEL_TARGETS } from "../shared/successCriteria";

const window = lastDaysWindow(7, new Date("2026-09-15T12:00:00Z"));

describe("operator metric queries", () => {
  it("counts signups, active users proxies, activation, and north star from fixtures", () => {
    const from = window.from;
    expect(
      computeDailySignups(
        [new Date(from.getTime() + 1000), new Date(from.getTime() - 1000)],
        window
      )
    ).toBe(1);
    expect(
      computeActivationCount([
        { userId: 1, focusDays: ["2026-09-14"], worshipDays: ["2026-09-14", "2026-09-13"] },
        { userId: 2, focusDays: ["2026-09-14"], worshipDays: ["2026-09-13"] },
      ])
    ).toBe(1);
    expect(
      computeNorthStar(
        [
          { lastSignedIn: new Date("2026-09-14T10:00:00Z"), completeDays: ["2026-09-14", "2026-09-15"] },
          { lastSignedIn: new Date("2026-09-14T11:00:00Z"), completeDays: ["2026-09-14"] },
          { lastSignedIn: new Date("2026-01-01T00:00:00Z"), completeDays: ["2026-09-14"] },
        ],
        { from: new Date("2026-09-14T00:00:00Z"), to: new Date("2026-09-16T00:00:00Z"), label: "t" }
      )
    ).toBe(1.5);
  });

  it("computes room adoption, repeats, order statuses, latency, and shares", () => {
    expect(computeRoomAdoption({ signups: 10, joinedRoom: 4 })).toBe(0.4);
    expect(computeRepeatRoomRate([1, 2, 3, 1])).toBe(0.5);
    expect(computeOrdersByStatus([{ status: "pending" }, { status: "confirmed" }, { status: "confirmed" }])).toEqual({
      pending: 1,
      confirmed: 2,
      rejected: 0,
    });
    expect(
      computeMedianReviewLatencyHours([
        { createdAt: new Date("2026-09-15T00:00:00Z"), reviewedAt: new Date("2026-09-15T10:00:00Z") },
        { createdAt: new Date("2026-09-15T00:00:00Z"), reviewedAt: new Date("2026-09-15T14:00:00Z") },
      ])
    ).toBe(12);
    expect(computeSharesCreated(5)).toBe(5);
    expect(FUNNEL_TARGETS).toHaveLength(6);
  });
});
