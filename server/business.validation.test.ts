import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { accessGrantInput, adminRoleInput, businessDiscountInput, businessPlanInput, unifiedSettingsInput } from "./product.validation";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { isAccessGrantActive, isPaymentMethodPublishable, isRootAdmin, ownerAdminEmail, PAYMENT_METHOD_DEFAULTS } from "./business.db";

describe("business validation", () => {
  it("accepts a bounded plan price and duration", () => {
    expect(businessPlanInput.safeParse({ slug: "pro-monthly", name: "أجزخانة Pro", description: null, priceCents: 9900, durationDays: 30, isActive: true }).success).toBe(true);
  });

  it("rejects invalid discount windows and percentages", () => {
    expect(businessDiscountInput.safeParse({ code: "WELCOME", name: "ترحيبي", discountType: "percent", value: 101, startsAt: "2026-08-23T10:00:00Z", endsAt: "2026-08-23T09:00:00Z", isActive: true }).success).toBe(false);
  });

  it("accepts a valid admin role mutation and rejects invalid ids", () => {
    expect(adminRoleInput.safeParse({ userId: 42, makeAdmin: true }).success).toBe(true);
    expect(adminRoleInput.safeParse({ userId: 0, makeAdmin: false }).success).toBe(false);
  });

  it("accepts a temporary access grant and rejects reversed dates", () => {
    expect(accessGrantInput.safeParse({ userId: 42, planId: null, startsAt: "2026-08-23T10:00:00Z", expiresAt: "2026-09-22T10:00:00Z", note: "اختبار" }).success).toBe(true);
    expect(accessGrantInput.safeParse({ userId: 42, planId: null, startsAt: "2026-09-22T10:00:00Z", expiresAt: "2026-08-23T10:00:00Z" }).success).toBe(false);
  });

  it("requires all unified settings groups", () => {
    expect(unifiedSettingsInput.safeParse({ theme: "dark", soundEnabled: true, soundVolume: 65, primaryColor: "#8e607c", timezone: "Africa/Cairo", quran: { mode: "surah", targetNumber: 1, reciter: "minshawi", openMushaf: true } }).success).toBe(true);
    expect(unifiedSettingsInput.safeParse({ theme: "neon", soundEnabled: true, soundVolume: 65, primaryColor: "#8e607c", timezone: "Africa/Cairo", quran: { mode: "surah", targetNumber: 1, reciter: "minshawi", openMushaf: true } }).success).toBe(false);
    expect(unifiedSettingsInput.safeParse({ theme: "light", soundEnabled: true, soundVolume: 65, primaryColor: "red", timezone: "Africa/Cairo", quran: { mode: "surah", targetNumber: 1, reciter: "minshawi", openMushaf: true } }).success).toBe(false);
  });
});


function contextFor(role: "admin" | "user"): TrpcContext {
  const now = new Date();
  return {
    user: { id: role === "admin" ? 1 : 2, openId: `${role}-test`, email: `${role}@example.com`, name: role, loginMethod: "test", role, createdAt: now, updatedAt: now, lastSignedIn: now },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("business authorization and payment readiness", () => {
  it("blocks a regular user from the admin overview", async () => {
    await expect(appRouter.createCaller(contextFor("user")).business.admin.overview()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("distinguishes active, expired, and revoked access", () => {
    const now = new Date("2026-08-23T12:00:00.000Z");
    expect(isAccessGrantActive({ startsAt: new Date("2026-08-23T11:00:00.000Z"), expiresAt: new Date("2026-08-23T13:00:00.000Z"), isRevoked: false }, now)).toBe(true);
    expect(isAccessGrantActive({ startsAt: new Date("2026-08-23T11:00:00.000Z"), expiresAt: new Date("2026-08-23T12:00:00.000Z"), isRevoked: false }, now)).toBe(false);
    expect(isAccessGrantActive({ startsAt: new Date("2026-08-23T11:00:00.000Z"), expiresAt: new Date("2026-08-23T13:00:00.000Z"), isRevoked: true }, now)).toBe(false);
  });

  it("recognizes only the configured root admin emails", () => {
    const owner = ownerAdminEmail();
    expect(owner).toBeTruthy();
    expect(isRootAdmin({ email: owner.toUpperCase() })).toBe(true);
    expect(isRootAdmin({ email: "a.mena@dpc.consulting" })).toBe(false);
  });

  it("FR-SUB-04 keeps the InstaPay and Vodafone Cash rows empty until an admin fills them", () => {
    expect(PAYMENT_METHOD_DEFAULTS.map((method) => method.provider)).toEqual(["instapay", "vodafone_cash"]);
    // No payment identifier is written in source: the placeholders carry no
    // number, and a row without one can never be published to a student.
    expect(PAYMENT_METHOD_DEFAULTS.every((method) => method.accountNumber === "")).toBe(true);
    expect(PAYMENT_METHOD_DEFAULTS.every((method) => method.isEnabled === false)).toBe(true);
    for (const method of PAYMENT_METHOD_DEFAULTS) {
      expect(isPaymentMethodPublishable(method)).toBe(false);
      expect(isPaymentMethodPublishable({ ...method, accountNumber: "01000000000", isEnabled: true })).toBe(true);
      expect(isPaymentMethodPublishable({ ...method, accountNumber: "01000000000", isEnabled: false })).toBe(false);
    }
  });

  it("FR-SUB-04 leaves no payment identifier written in application source", () => {
    const sources = [
      "./business.db.ts",
      "../client/src/pages/Pricing.tsx",
      "../client/src/pages/super-admin/Sections.tsx",
    ].map((file) => readFileSync(new URL(file, import.meta.url), "utf8"));
    for (const source of sources) {
      expect(source).not.toMatch(/01154061733|01032868503/);
    }
  });
});
