import { describe, expect, it } from "vitest";
import {
  applyDiscountAmount,
  canUseStudyRooms,
  DEFAULT_SAAS_PLANS,
  describeRoomEntryRefusal,
  formatEgpFromCents,
  isRoomsGracePeriod,
  ORG_SEAT_LIMIT,
  ROOM_SUPPORT_HREF,
  ROOMS_PAID_STARTS_AT,
} from "./saas";
import { organizationSeatSavingsPercent } from "../shared/saasPlans";

describe("saas room entitlement", () => {
  it("seeds the approved individual and organization prices", () => {
    expect(DEFAULT_SAAS_PLANS.map((plan) => [plan.slug, plan.priceCents, plan.seatLimit])).toEqual([
      ["individual-monthly", 4000, 1],
      ["individual-yearly", 40000, 1],
      ["org-monthly", 18000, 5],
      ["org-yearly", 180000, 5],
    ]);
    expect(ORG_SEAT_LIMIT).toBe(5);
    expect(formatEgpFromCents(4000)).toMatch(/٤٠|40/);
  });

  it("keeps rooms open before 1 November 2026 and closed after without entitlement", () => {
    expect(isRoomsGracePeriod(new Date("2026-10-31T20:00:00+02:00"))).toBe(true);
    expect(isRoomsGracePeriod(new Date("2026-11-01T00:00:00+02:00"))).toBe(false);
    expect(ROOMS_PAID_STARTS_AT.toISOString()).toBe(new Date("2026-11-01T00:00:00+02:00").toISOString());
    expect(canUseStudyRooms({ hasActiveEntitlement: false, now: new Date("2026-10-15") })).toBe(true);
    expect(canUseStudyRooms({ hasActiveEntitlement: false, now: new Date("2026-11-02") })).toBe(false);
    expect(canUseStudyRooms({ hasActiveEntitlement: true, now: new Date("2026-11-02") })).toBe(true);
    expect(canUseStudyRooms({ isAdmin: true, hasActiveEntitlement: false, now: new Date("2026-11-02") })).toBe(true);
    expect(organizationSeatSavingsPercent()).toBe(10);
    expect(canUseStudyRooms({ hasActiveEntitlement: false, now: new Date("2026-11-02"), phase: "soft" })).toBe(true);
    expect(canUseStudyRooms({ hasActiveEntitlement: false, now: new Date("2026-11-02"), phase: "beta" })).toBe(true);
  });

  it("AC-01 phrases each room refusal with the destination it can actually reach", () => {
    const paywall = describeRoomEntryRefusal({ reason: "paywall", pricingAvailable: true });
    expect(paywall.message).toContain("تحتاج اشتراكًا");
    expect(paywall.message).toContain("/pricing");
    expect(paywall.actionHref).toBe("/pricing");

    const pricingDown = describeRoomEntryRefusal({ reason: "paywall", pricingAvailable: false });
    expect(pricingDown.message).toContain("تحتاج اشتراكًا");
    expect(pricingDown.message).not.toContain("/pricing");
    expect(pricingDown.actionHref).toBe(ROOM_SUPPORT_HREF);

    const broken = describeRoomEntryRefusal({ reason: "check_failed" });
    expect(broken.message).toContain("مؤقت");
    expect(broken.message).not.toContain("تحتاج اشتراكًا");
    expect(broken.actionHref).toBe(ROOM_SUPPORT_HREF);
  });

  it("applies an open percent discount to a room plan", () => {
    const amount = applyDiscountAmount(18000, {
      discountType: "percent",
      value: 10,
      startsAt: new Date("2026-01-01"),
      endsAt: new Date("2026-12-31"),
      isActive: true,
    }, new Date("2026-09-13"));
    expect(amount).toBe(16200);
  });
});
