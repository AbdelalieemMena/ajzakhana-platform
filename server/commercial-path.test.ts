import { describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";
import {
  assertOrderReviewable,
  canAddOrganizationSeat,
  canUseStudyRooms,
  getLaunchPhase,
  isRoomsGracePeriod,
} from "./saas";
import { organizationSeatSavingsPercent } from "../shared/saasPlans";
import { NOT_ADMIN_ERR_MSG } from "@shared/const";

const businessDb = vi.hoisted(() => ({
  submitSubscriptionOrder: vi.fn().mockResolvedValue({ id: 11, amountCents: 4000 }),
  reviewSubscriptionOrder: vi.fn(),
  inviteOrganizationMember: vi.fn(),
  saveAccessGrant: vi.fn().mockResolvedValue({ id: 3 }),
  exportLaunchNoticeAudience: vi.fn().mockResolvedValue({
    emails: ["one@example.com"],
    count: 1,
    subject: "غرف أجزخانة من 1 نوفمبر — وباقي يومك يبقى لك مجانًا",
    body: "قالب",
  }),
  getPublicBillingCatalog: vi.fn(),
  getMyOrganization: vi.fn(),
  getRoomAccessSnapshot: vi.fn(),
  getUnifiedBusinessOverview: vi.fn(),
  listBusinessUsers: vi.fn(),
  listMySubscriptionOrders: vi.fn(),
  previewCheckoutAmount: vi.fn(),
  removeOrganizationMember: vi.fn(),
  revokeAccessGrant: vi.fn(),
  saveBusinessDiscount: vi.fn(),
  saveBusinessPlan: vi.fn(),
  getUserAccessStatus: vi.fn(),
  isRootAdmin: vi.fn().mockReturnValue(false),
  setAdminRole: vi.fn(),
  userHasRoomAccess: vi.fn().mockResolvedValue(true),
}));

vi.mock("./business.db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./business.db")>();
  return { ...actual, ...businessDb };
});

vi.mock("./metrics", () => ({
  loadOperatorMetrics: vi.fn().mockResolvedValue({ window: { label: "آخر 30 يومًا" }, funnel: { ok: true, value: [] } }),
}));

import { appRouter } from "./routers";

const adminUser = {
  id: 1,
  openId: "admin-open",
  name: "مشرف",
  email: "admin@example.com",
  loginMethod: "google",
  role: "admin" as const,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
  referredByShareToken: null,
};

const studentUser = { ...adminUser, id: 7, openId: "student-open", email: "student@example.com", role: "user" as const };

const context = (user: typeof adminUser | typeof studentUser): TrpcContext => ({
  user,
  req: { headers: {}, protocol: "https" } as TrpcContext["req"],
  res: {} as TrpcContext["res"],
});

describe("commercial path", () => {
  it("submits an order, confirms, rejects a second confirm, blocks the sixth seat, and issues a grant", async () => {
    businessDb.reviewSubscriptionOrder
      .mockResolvedValueOnce({ success: true })
      .mockRejectedValueOnce(new Error("Order already reviewed"));
    businessDb.inviteOrganizationMember
      .mockResolvedValueOnce({ success: true })
      .mockRejectedValueOnce(new Error("اكتملت المقاعد الخمسة في دائرتك."));

    const admin = appRouter.createCaller(context(adminUser));
    const student = appRouter.createCaller(context(studentUser));

    await student.business.checkout.submit({
      planId: 1,
      provider: "instapay",
      transferReference: "op-1234",
    });
    expect(businessDb.submitSubscriptionOrder).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, planId: 1 }));

    await admin.business.admin.reviewOrder({ id: 11, decision: "confirmed" });
    await expect(admin.business.admin.reviewOrder({ id: 11, decision: "confirmed" })).rejects.toThrow(/already reviewed|روجع/i);

    await student.business.organization.invite({ email: "friend@example.com" });
    await expect(student.business.organization.invite({ email: "sixth@example.com" })).rejects.toThrow("اكتملت المقاعد الخمسة في دائرتك.");

    await admin.business.admin.grantAccess({
      userId: 7,
      planId: null,
      startsAt: new Date("2026-11-02"),
      expiresAt: new Date("2027-02-02"),
      note: "منحة أجزخانة",
      source: "grant",
    });
    expect(businessDb.saveAccessGrant).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, source: "grant" }));

    expect(canAddOrganizationSeat(5)).toBe(false);
    expect(() => assertOrderReviewable("confirmed")).toThrow("Order already reviewed");
    expect(organizationSeatSavingsPercent()).toBe(10);
  });

  it("refuses a non-administrator email export", async () => {
    const student = appRouter.createCaller(context(studentUser));
    await expect(student.business.admin.exportNotice()).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: NOT_ADMIN_ERR_MSG,
    });
    const admin = appRouter.createCaller(context(adminUser));
    const file = await admin.business.admin.exportNotice();
    expect(file.emails).toEqual(["one@example.com"]);
    expect(file.body).toContain("قالب");
  });

  it("keeps the default launch phase identical to today's paywall calendar", () => {
    expect(getLaunchPhase()).toBe("full");
    expect(isRoomsGracePeriod(new Date("2026-10-31T20:00:00+02:00"), "full")).toBe(true);
    expect(canUseStudyRooms({ hasActiveEntitlement: false, now: new Date("2026-11-02"), phase: "full" })).toBe(false);
    expect(canUseStudyRooms({ hasActiveEntitlement: false, now: new Date("2026-11-02"), phase: "soft" })).toBe(true);
    expect(canUseStudyRooms({ hasActiveEntitlement: false, now: new Date("2026-11-02"), phase: "beta" })).toBe(true);
  });
});
