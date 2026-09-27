import { createElement } from "react";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";
import { NOT_ADMIN_ERR_MSG } from "@shared/const";
import { grantUserCopy, pricingHeadline } from "../client/src/lib/saasCopy";
import { CURRENT_USERS_NOTICE_EMAIL, ROOM_PAYWALL_MESSAGE, ROOM_SUPPORT_HREF } from "./saas";
import { DEFAULT_SUPPORT_CONTACT } from "../shared/support";
import { consumeRateLimit, rateLimitScope, readLimitEnv } from "./httpLimits";
import SuperAdminOverview from "../client/src/pages/super-admin/Overview";
import { accessGrantInput, checkoutInput } from "./product.validation";

const harness = vi.hoisted(() => ({
  memory: null as null | {
    store: Record<string, Array<Record<string, unknown>>>;
    db: unknown;
    reset: () => void;
    breakSeatCount: () => void;
    breakEntitlementRead: () => void;
    seedUser: (row: Record<string, unknown>) => Record<string, unknown>;
    seedPlan: (row: Record<string, unknown>) => Record<string, unknown>;
    seedPaymentMethod: (row: Record<string, unknown>) => Record<string, unknown>;
  },
}));

type Memory = NonNullable<typeof harness.memory>;

vi.mock("./db", async () => {
  const { createPaymentMemory } = await import("./payment-path.memory");
  harness.memory = createPaymentMemory();
  return { getDb: async () => harness.memory!.db };
});

vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: () => ({ isAuthenticated: true, user: { id: 7, email: "student@example.com", role: "user" } }),
}));

vi.mock("@/hooks/useCmsPage", () => ({
  useCmsPage: () => ({
    t: (_key: string, fallback = "") => fallback,
    show: () => true,
    page: null,
    seo: undefined,
  }),
}));

vi.mock("wouter", () => ({
  useLocation: () => ["/pricing", vi.fn()],
  Link: ({ children }: { children: unknown }) => children,
}));

vi.mock("@/lib/trpc", () => {
  const mutation = { mutate: vi.fn(), isPending: false };
  return {
    trpc: {
      business: {
        catalog: {
          useQuery: () => ({
            data: {
              plans: [
                { id: 1, slug: "individual-monthly", name: "رفيق الغرفة", description: "غرفة لك", priceCents: 4000, durationDays: 30, kind: "individual", seatLimit: 1, currency: "EGP", isActive: true },
                { id: 2, slug: "individual-yearly", name: "عام من الرفقة", description: "سنة", priceCents: 40000, durationDays: 365, kind: "individual", seatLimit: 1, currency: "EGP", isActive: true },
                { id: 3, slug: "org-monthly", name: "دائرة المذاكرة", description: "خمسة", priceCents: 18000, durationDays: 30, kind: "organization", seatLimit: 5, currency: "EGP", isActive: true },
                { id: 4, slug: "org-yearly", name: "عام الجماعة", description: "سنة", priceCents: 180000, durationDays: 365, kind: "organization", seatLimit: 5, currency: "EGP", isActive: true },
              ],
              paymentMethods: [
                { provider: "instapay", displayName: "InstaPay", accountNumber: "01154061733", isEnabled: true },
                { provider: "vodafone_cash", displayName: "فودافون كاش", accountNumber: "01032868503", isEnabled: true },
              ],
            },
            isLoading: false,
          }),
        },
        access: { rooms: { useQuery: () => ({ data: { source: "grant", label: "تم فتح غرف المذاكرة لك بمنحة أجزخانة. الرفقة حق، لا منّة." }, isLoading: false }) } },
        checkout: {
          mine: { useQuery: () => ({ data: [], isLoading: false }) },
          submit: { useMutation: () => mutation },
        },
        organization: {
          mine: { useQuery: () => ({ data: null, isLoading: false }) },
          invite: { useMutation: () => mutation },
        },
      },
      useUtils: () => ({ business: { checkout: { mine: { invalidate: vi.fn() } } } }),
    },
  };
});

import { appRouter } from "./routers";
import {
  getRoomAccessSnapshot,
  isPaymentMethodPublishable,
  reviewSubscriptionOrder,
  submitSubscriptionOrder,
} from "./business.db";
import Pricing from "../client/src/pages/Pricing";
import { organizationSeatCopy, organizationSeatSavingsPercent } from "../shared/saasPlans";

type Memory = NonNullable<typeof harness.memory>;

const SHAME_COPY = [/مش قادر/, /فقير/, /إعفاء/, /مساعدة مالية/, /unable to pay/i, /can't pay/i, /cannot pay/i];

function context(user: { id: number; email: string; role: "admin" | "user"; name?: string }): TrpcContext {
  const now = new Date();
  return {
    user: {
      id: user.id,
      openId: `open-${user.id}`,
      name: user.name ?? user.email,
      email: user.email,
      loginMethod: "test",
      role: user.role,
      createdAt: now,
      updatedAt: now,
      lastSignedIn: now,
      referredByShareToken: null,
    },
    req: { headers: {}, protocol: "https" } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function seedCatalog(memory: Memory) {
  // FR-SUB-04: nothing supplies these numbers but configuration — there is no
  // code-side fallback left, so the fixture has to configure them as an admin
  // would.
  memory.seedPaymentMethod({ provider: "instapay", displayName: "InstaPay", accountNumber: "01154061733", isEnabled: true });
  memory.seedPaymentMethod({ provider: "vodafone_cash", displayName: "Vodafone Cash", accountNumber: "01032868503", isEnabled: true });
  memory.seedPaymentMethod({ provider: "support_contact", kind: "contact", displayName: "رقم الدعم والواتساب", accountNumber: "201154061733", isEnabled: true });
  memory.seedUser({ id: 1, email: "admin@example.com", name: "مشرف", role: "admin" });
  memory.seedUser({ id: 7, email: "student@example.com", name: "طالب", role: "user" });
  memory.seedPlan({ id: 1, slug: "individual-monthly", name: "رفيق الغرفة", priceCents: 4000, durationDays: 30, kind: "individual", seatLimit: 1 });
  memory.seedPlan({ id: 2, slug: "individual-yearly", name: "عام من الرفقة", priceCents: 40000, durationDays: 365, kind: "individual", seatLimit: 1 });
  memory.seedPlan({ id: 3, slug: "org-monthly", name: "دائرة المذاكرة", priceCents: 18000, durationDays: 30, kind: "organization", seatLimit: 5 });
  memory.seedPlan({ id: 4, slug: "org-yearly", name: "عام الجماعة", priceCents: 180000, durationDays: 365, kind: "organization", seatLimit: 5 });
}

describe("saas payment path", () => {
  beforeEach(() => {
    harness.memory?.reset();
    vi.useRealTimers();
    (globalThis as unknown as { React: typeof React }).React = React;
  });

  it("FR-SUB-02 renders the four priced plans and the manual-transfer form", () => {
    const html = renderToStaticMarkup(createElement(Pricing));
    expect(html).toContain(pricingHeadline);
    expect(html).toContain("رفيق الغرفة");
    expect(html).toContain("عام من الرفقة");
    expect(html).toContain("دائرة المذاكرة");
    expect(html).toContain("عام الجماعة");
    expect(html).toContain("٤٠");
    expect(html).toContain("٤٠٠");
    expect(html).toContain("١٨٠");
    expect(html).toContain("١٬٨٠٠");
    // FR-GRW-04: the circle's per-seat saving has to be stated in words and
    // derived from the plan prices, not left for the visitor to divide.
    expect(html).toContain(organizationSeatCopy());
    expect(organizationSeatCopy()).toContain("أوفر");
    // Derived from the seeded plans (180/5 against 40), not written by hand.
    expect(organizationSeatSavingsPercent()).toBe(10);
    expect(organizationSeatCopy()).toContain("10٪");
    expect(html).toContain("حوّل… ثم أتمّ الباب");
    expect(html).toContain("InstaPay");
    expect(html).toContain("01154061733");
    expect(html).toContain("رقم العملية");
    expect(html).toContain("أبلغت عن التحويل");
    expect(html).toContain("منحة أجزخانة");
    expect(html).toContain(grantUserCopy);
    for (const pattern of SHAME_COPY) expect(html).not.toMatch(pattern);
  });

  it("FR-SUB-03 accepts a transfer declaration for each of the four plans", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    for (const [index, planId] of [1, 2, 3, 4].entries()) {
      memory.store.subscription_orders.length = 0;
      const submitted = await student.business.checkout.submit({
        planId,
        provider: index % 2 === 0 ? "instapay" : "vodafone_cash",
        transferReference: `ref-plan-${planId}`,
      });
      expect(submitted.plan.id).toBe(planId);
      const mine = await student.business.checkout.mine();
      expect(mine).toHaveLength(1);
      expect(mine[0]?.status).toBe("pending");
      expect(mine[0]?.plan?.id).toBe(planId);
      expect(mine[0]?.createdAt).toBeInstanceOf(Date);
      expect(mine[0]?.transferReference).toBe(`ref-plan-${planId}`);
    }
    expect(checkoutInput.safeParse({ planId: 1, provider: "instapay", transferReference: "abc" }).success).toBe(false);
  });

  it("FR-ADM-01 shows pending orders to admin and rejects a student session", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    vi.setSystemTime(new Date("2026-10-02T09:15:00+02:00"));
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    const admin = appRouter.createCaller(context({ id: 1, email: "admin@example.com", role: "admin" }));
    await student.business.checkout.submit({ planId: 1, provider: "instapay", transferReference: "op-5555" });
    await expect(student.business.admin.overview()).rejects.toMatchObject({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    await expect(student.business.admin.reviewOrder({ id: 1, decision: "confirmed" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    const overview = await admin.business.admin.overview();
    expect(overview.metrics.pendingOrders).toBe(1);
    expect(overview.orders[0]?.status).toBe("pending");
    expect(overview.orders[0]?.plan?.name).toBe("رفيق الغرفة");
    expect(overview.orders[0]?.transferReference).toBe("op-5555");
    expect(new Date(overview.orders[0]?.createdAt as Date).toISOString()).toContain("2026-10-02");
    const html = renderToStaticMarkup(
      createElement(SuperAdminOverview, {
        liveUsers: 1,
        liveActive7d: 1,
        liveUniversity: 0,
        livePending: 1,
        liveRevenueHint: 0,
        liveOrders: [
          {
            id: 1,
            amountCents: 4000,
            transferReference: "op-5555",
            status: "pending",
            createdAt: "2026-10-02T07:15:00.000Z",
            user: { name: "طالب", email: "student@example.com" },
            plan: { name: "رفيق الغرفة" },
          },
        ],
        onAction: () => undefined,
        onOpenPayments: () => undefined,
        onReviewOrder: () => undefined,
      })
    );
    expect(html).toContain("op-5555");
    expect(html).toContain("رفيق الغرفة");
    expect(html).toContain("قيد المراجعة");
  });

  it("FR-SUB-04 serves only the identifiers an admin configured, and none from source", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    const admin = appRouter.createCaller(context({ id: 1, email: "admin@example.com", role: "admin" }));
    const configured = await student.business.catalog();
    expect(configured.paymentMethods.map((method) => [method.provider, method.accountNumber])).toEqual([
      ["instapay", "01154061733"],
      ["vodafone_cash", "01032868503"],
    ]);

    // Switching a method off hides it from students immediately (FR-ADM-05).
    await admin.business.admin.savePaymentMethod({ provider: "vodafone_cash", displayName: "Vodafone Cash", accountNumber: "01032868503", isEnabled: false });
    const afterDisable = await student.business.catalog();
    expect(afterDisable.paymentMethods.map((method) => method.provider)).toEqual(["instapay"]);
    await expect(
      student.business.checkout.submit({ planId: 1, provider: "vodafone_cash", transferReference: "op-off" })
    ).rejects.toThrow();

    // A new number takes effect without a deploy.
    await admin.business.admin.savePaymentMethod({ provider: "instapay", displayName: "InstaPay", accountNumber: "01200000000", isEnabled: true });
    expect((await student.business.catalog()).paymentMethods[0]?.accountNumber).toBe("01200000000");
    expect(memory.store.business_audit_logs.some((row) => row.action === "update_payment_method")).toBe(true);
    // The audit records the change, never the number itself.
    expect(String(memory.store.business_audit_logs.at(-1)?.metadata)).not.toContain("01200000000");

    // Nothing configured means nothing shown — the code has no number to offer.
    memory.store.business_payment_methods = [];
    expect((await student.business.catalog()).paymentMethods).toEqual([]);
  });

  it("FR-SUP-01 lets an admin correct the support number, and every contact route follows", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    const admin = appRouter.createCaller(context({ id: 1, email: "admin@example.com", role: "admin" }));
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));

    // Seeded with the number already in use, so the migration changes nothing.
    const seeded = await student.business.supportContact();
    expect(seeded.phone).toBe("201154061733");
    expect(seeded.whatsappUrl).toBe("https://wa.me/201154061733");
    expect(seeded.telUrl).toBe("tel:+201154061733");
    // Stored international, shown local — an Egyptian reader sees 01154061733.
    expect(seeded.displayPhone).toBe("01154061733");

    await admin.business.admin.savePaymentMethod({
      provider: "support_contact",
      displayName: "رقم الدعم والواتساب",
      accountNumber: "201000000001",
      isEnabled: true,
    });
    const updated = await student.business.supportContact();
    expect(updated.whatsappUrl).toBe("https://wa.me/201000000001");
    expect(updated.displayPhone).toBe("01000000001");
    expect((await student.business.catalog()).supportContact.whatsappUrl).toBe("https://wa.me/201000000001");

    // AC-01's contact route is the corrected number, not a compiled-in one.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-02T12:00:00+02:00"));
    memory.store.business_plans = [];
    const refused = await student.business.access.rooms();
    expect(refused.actionHref).toBe("https://wa.me/201000000001");
    expect(refused.message).toContain("https://wa.me/201000000001");
  });

  it("FR-SUP-01 never offers the support number as somewhere to transfer money", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    const catalog = await student.business.catalog();
    expect(catalog.paymentMethods.map((method) => method.provider)).toEqual(["instapay", "vodafone_cash"]);
    expect(catalog.paymentMethods.some((method) => method.accountNumber === "201154061733")).toBe(false);
    // Even switched on and carrying a number, a contact row is not a payment row.
    expect(isPaymentMethodPublishable({ provider: "support_contact", accountNumber: "201154061733", isEnabled: true })).toBe(false);
  });

  it("FR-SUP-01 keeps a contact route when the support number cannot be read", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    // The database is the thing that broke; the contact route still answers.
    memory.breakEntitlementRead();
    memory.store.business_payment_methods = [];
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    const contact = await student.business.supportContact();
    expect(contact.whatsappUrl).toBe(DEFAULT_SUPPORT_CONTACT.whatsappUrl);
    expect(contact.phone).toBeTruthy();
  });

  it("AC-01 keeps the room list visible but refuses entry, pointing at the plans page", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    vi.useFakeTimers();
    // The gate is read from a controlled clock, never from today's date.
    vi.setSystemTime(new Date("2026-11-02T12:00:00+02:00"));
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    // The list itself stays open — refusing entry must not blank the page.
    await expect(student.product.rooms.list()).resolves.toEqual([]);
    const snapshot = await student.business.access.rooms();
    expect(snapshot.allowed).toBe(false);
    expect(snapshot.reason).toBe("paywall");
    expect(snapshot.message).toContain("تحتاج اشتراكًا");
    expect(snapshot.actionHref).toBe("/pricing");
    expect(snapshot.message).toContain("/pricing");
    await expect(
      student.product.rooms.create({ subjectId: 1, roomType: "course", title: "غرفة التشريح", goal: "إنهاء الفصل الأول" })
    ).rejects.toMatchObject({ code: "FORBIDDEN", message: expect.stringContaining("/pricing") });
    await expect(
      student.product.rooms.join({ inviteCode: "AJZ-ABC1234" })
    ).rejects.toMatchObject({ code: "FORBIDDEN", message: expect.stringContaining("/pricing") });
    expect(memory.store.study_rooms ?? []).toHaveLength(0);
  });

  it("AC-01 blames the broken check, not the user, when the entitlement query fails", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-02T12:00:00+02:00"));
    memory.breakEntitlementRead();
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    await expect(student.product.rooms.list()).resolves.toEqual([]);
    const snapshot = await student.business.access.rooms();
    expect(snapshot.allowed).toBe(false);
    expect(snapshot.reason).toBe("check_failed");
    expect(snapshot.message).toContain("مؤقت");
    // A system failure must never be reported as a payment problem.
    expect(snapshot.message).not.toContain("تحتاج اشتراكًا");
    expect(snapshot.message).not.toContain("/pricing");
    expect(snapshot.actionHref).toBe(ROOM_SUPPORT_HREF);
    await expect(
      student.product.rooms.join({ inviteCode: "AJZ-ABC1234" })
    ).rejects.toMatchObject({ code: "FORBIDDEN", message: expect.stringContaining("مؤقت") });
  });

  it("AC-01 offers a contact route instead of a dead link when the plans page cannot be served", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-02T12:00:00+02:00"));
    // No active plan left to render: /pricing would load an empty page.
    memory.store.business_plans = [];
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    const snapshot = await student.business.access.rooms();
    expect(snapshot.allowed).toBe(false);
    expect(snapshot.reason).toBe("paywall");
    // The restriction is still explained…
    expect(snapshot.message).toContain("تحتاج اشتراكًا");
    // …but the user is sent somewhere that answers.
    expect(snapshot.message).not.toContain("/pricing");
    expect(snapshot.actionHref).toBe(ROOM_SUPPORT_HREF);
    expect(snapshot.actionLabel).toBe("راسلنا");
    await expect(
      student.product.rooms.join({ inviteCode: "AJZ-ABC1234" })
    ).rejects.toMatchObject({ code: "FORBIDDEN", message: expect.stringContaining("راسلنا") });
  });

  it("AC-02 confirms an individual monthly order for 30 days and rejects a second confirm", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-02T12:00:00+02:00"));
    const admin = appRouter.createCaller(context({ id: 1, email: "admin@example.com", role: "admin" }));
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    const submitted = await student.business.checkout.submit({ planId: 1, provider: "instapay", transferReference: "op-indiv" });
    await admin.business.admin.reviewOrder({ id: submitted.id, decision: "confirmed" });
    const grant = memory.store.user_access_grants[0];
    expect(grant?.source).toBe("paid");
    expect(grant?.userId).toBe(7);
    const confirmedAt = new Date("2026-11-02T12:00:00+02:00");
    expect((grant?.startsAt as Date).getTime()).toBe(confirmedAt.getTime());
    expect((grant?.expiresAt as Date).getTime()).toBe(confirmedAt.getTime() + 30 * 24 * 60 * 60 * 1000);
    const snapshot = await student.business.access.rooms();
    expect(snapshot.allowed).toBe(true);
    expect(snapshot.source).toBe("paid");
    await expect(admin.business.admin.reviewOrder({ id: submitted.id, decision: "confirmed" })).rejects.toThrow(/already reviewed|روجع/i);
    expect(memory.store.user_access_grants).toHaveLength(1);
    expect((memory.store.user_access_grants[0]?.expiresAt as Date).getTime()).toBe((grant?.expiresAt as Date).getTime());
    expect(memory.store.subscription_orders[0]?.status).toBe("confirmed");
  });

  it("AC-02 starts an early renewal where the current access ends, keeping the days left", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-02T12:00:00+02:00"));
    const admin = appRouter.createCaller(context({ id: 1, email: "admin@example.com", role: "admin" }));
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    const first = await student.business.checkout.submit({ planId: 1, provider: "instapay", transferReference: "op-renew-1" });
    await admin.business.admin.reviewOrder({ id: first.id, decision: "confirmed" });
    vi.setSystemTime(new Date("2026-11-22T12:00:00+02:00"));
    const second = await student.business.checkout.submit({ planId: 1, provider: "instapay", transferReference: "op-renew-2" });
    await admin.business.admin.reviewOrder({ id: second.id, decision: "confirmed" });
    const [current, renewal] = memory.store.user_access_grants;
    expect((renewal?.startsAt as Date).getTime()).toBe((current?.expiresAt as Date).getTime());
    expect((renewal?.expiresAt as Date).getTime()).toBe((current?.expiresAt as Date).getTime() + 30 * 24 * 60 * 60 * 1000);
  });

  it("AC-02 rolls back when confirmation cannot finish, leaving the order pending", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    await submitSubscriptionOrder({
      userId: 7,
      planId: 1,
      provider: "instapay",
      transferReference: "op-partial",
    });
    memory.store.business_plans = [];
    await expect(reviewSubscriptionOrder({ actorUserId: 1, id: 1, decision: "confirmed" })).rejects.toThrow("Plan not found");
    expect(memory.store.subscription_orders[0]?.status).toBe("pending");
    expect(memory.store.user_access_grants).toHaveLength(0);
  });

  it("AC-03 refuses a sixth seat, then allows invite after a member is removed", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-02T12:00:00+02:00"));
    const owner = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user", name: "مالك" }));
    const admin = appRouter.createCaller(context({ id: 1, email: "admin@example.com", role: "admin" }));
    const extras = [8, 9, 10, 11, 12].map((id) => {
      const email = `member${id}@example.com`;
      memory.seedUser({ id, email, name: `رفيق ${id}`, role: "user" });
      return email;
    });
    const submitted = await owner.business.checkout.submit({ planId: 3, provider: "instapay", transferReference: "op-org" });
    await admin.business.admin.reviewOrder({ id: submitted.id, decision: "confirmed" });
    expect(memory.store.user_access_grants[0]?.source).toBe("org");
    await owner.business.organization.invite({ email: extras[0] });
    await owner.business.organization.invite({ email: extras[1] });
    await owner.business.organization.invite({ email: extras[2] });
    await owner.business.organization.invite({ email: extras[3] });
    await expect(owner.business.organization.invite({ email: extras[4] })).rejects.toThrow("اكتملت المقاعد الخمسة في دائرتك.");
    const sixthBefore = extras[4];
    expect(memory.store.organization_members).toHaveLength(5);
    await owner.business.organization.remove({ userId: 8 });
    await owner.business.organization.invite({ email: sixthBefore });
    const org = await owner.business.organization.mine();
    expect(org?.members).toHaveLength(5);
    expect(org?.members.some((member) => member.email === sixthBefore)).toBe(true);
  });

  it("AC-03 blocks an invite when the seat count cannot be read", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    memory.store.organizations.push({ id: 1, name: "دائرة", ownerUserId: 7, createdAt: new Date() });
    memory.store.organization_members.push({ id: 1, organizationId: 1, userId: 7, role: "owner" });
    memory.seedUser({ id: 20, email: "new@example.com", name: "جديد", role: "user" });
    memory.breakSeatCount();
    const owner = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    await expect(owner.business.organization.invite({ email: "new@example.com" })).rejects.toThrow("تعذر قراءة عدد المقاعد. أعد المحاولة.");
    expect(memory.store.organization_members).toHaveLength(1);
  });

  it("AC-04 issues a grant, never a payment, and closes it on the expiry date", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-02T12:00:00+02:00"));
    const admin = appRouter.createCaller(context({ id: 1, email: "admin@example.com", role: "admin" }));
    await admin.business.admin.grantAccess({
      userId: 7,
      planId: null,
      startsAt: new Date("2026-11-02T12:00:00+02:00"),
      expiresAt: new Date("2026-12-02T12:00:00+02:00"),
      note: "منحة أجزخانة",
      source: "grant",
    });
    expect(memory.store.user_access_grants[0]?.source).toBe("grant");
    expect(memory.store.business_audit_logs.some((row) => row.action === "grant_scholarship")).toBe(true);
    const open = await getRoomAccessSnapshot(7, "user");
    expect(open.allowed).toBe(true);
    expect(open.source).toBe("grant");
    expect(open.label).toBe("وصول الغرف: منحة أجزخانة");
    vi.setSystemTime(new Date("2026-12-02T12:00:00+02:00"));
    const closed = await getRoomAccessSnapshot(7, "user");
    expect(closed.allowed).toBe(false);
    expect(closed.source).toBeNull();
    expect(accessGrantInput.safeParse({
      userId: 7,
      startsAt: "2026-12-02T12:00:00.000Z",
      expiresAt: "2026-11-02T12:00:00.000Z",
      source: "grant",
    }).success).toBe(false);
    for (const pattern of SHAME_COPY) {
      expect(grantUserCopy).not.toMatch(pattern);
      expect(open.label).not.toMatch(pattern);
      expect(ROOM_PAYWALL_MESSAGE).not.toMatch(pattern);
      expect(CURRENT_USERS_NOTICE_EMAIL.body).not.toMatch(pattern);
    }
  });

  it("FR-SUB-07 rejects an order with an audit reason and no access", async () => {
    const memory = harness.memory!;
    seedCatalog(memory);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-02T12:00:00+02:00"));
    const admin = appRouter.createCaller(context({ id: 1, email: "admin@example.com", role: "admin" }));
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    const submitted = await student.business.checkout.submit({ planId: 1, provider: "instapay", transferReference: "op-rej" });
    await admin.business.admin.reviewOrder({ id: submitted.id, decision: "rejected", note: "الرقم غير مطابق لكشف إنستا باي" });
    expect(memory.store.subscription_orders[0]?.status).toBe("rejected");
    expect(memory.store.user_access_grants).toHaveLength(0);
    const audit = memory.store.business_audit_logs.find((row) => row.action === "reject_order");
    expect(audit?.targetType).toBe("subscription_order");
    expect(String(audit?.metadata)).toContain("الرقم غير مطابق لكشف إنستا باي");
    const snapshot = await student.business.access.rooms();
    expect(snapshot.allowed).toBe(false);
  });

  it("NFR-SEC-04 rate-limits checkout and auth per client", () => {
    expect(rateLimitScope("/api/trpc/business.checkout.submit")).toBe("checkout");
    expect(rateLimitScope("/api/oauth/callback")).toBe("auth");
    expect(rateLimitScope("/api/cms/auth/login")).toBe("auth");
    expect(readLimitEnv("RATE_LIMIT_CHECKOUT_MAX", 8)).toBe(8);
    expect(readLimitEnv("RATE_LIMIT_AUTH_MAX", 30)).toBe(30);
    expect(readLimitEnv("RATE_LIMIT_WINDOW_MS", 10 * 60 * 1000)).toBe(10 * 60 * 1000);
    let bucket: ReturnType<typeof consumeRateLimit>["bucket"] | undefined;
    for (let index = 0; index < 8; index += 1) {
      const result = consumeRateLimit(bucket, 1_000 + index, 10 * 60 * 1000, 8);
      expect(result.allowed).toBe(true);
      bucket = result.bucket;
    }
    expect(consumeRateLimit(bucket, 1_020, 10 * 60 * 1000, 8).allowed).toBe(false);
    let authBucket: ReturnType<typeof consumeRateLimit>["bucket"] | undefined;
    for (let index = 0; index < 30; index += 1) {
      const result = consumeRateLimit(authBucket, 1_000 + index, 10 * 60 * 1000, 30);
      expect(result.allowed).toBe(true);
      authBucket = result.bucket;
    }
    expect(consumeRateLimit(authBucket, 2_000, 10 * 60 * 1000, 30).allowed).toBe(false);
    const appSource = readFileSync(new URL("./_core/app.ts", import.meta.url), "utf8");
    expect(appSource).toContain("بلغت حد المحاولات. انتظر قليلًا ثم أعد المحاولة.");
    expect(appSource).toContain('RATE_LIMIT_CHECKOUT_MAX", 8)');
    expect(appSource).toContain('RATE_LIMIT_AUTH_MAX", 30)');
  });
});
