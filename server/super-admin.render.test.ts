import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BOOT_FADE_MS, BOOT_HOLD_MS, BOOT_READY_MS, LOGO_CYCLE_MS } from "../shared/brandMotion";
import { parseSuperAdminSection, SUPER_ADMIN_GROUPS } from "../shared/superAdmin";
import SuperAdminOverview from "../client/src/pages/super-admin/Overview";
import { isOperatorPath } from "../shared/operator";

describe("super admin control center", () => {
  it("keeps platform, finance, content, analytics, and system groups", () => {
    expect(SUPER_ADMIN_GROUPS.map((group) => group.id)).toEqual([
      "platform",
      "finance",
      "content",
      "analytics",
      "system",
    ]);
    expect(parseSuperAdminSection(undefined)).toBe("overview");
    expect(parseSuperAdminSection("payments")).toBe("payments");
    expect(parseSuperAdminSection("unknown")).toBe("overview");
  });

  it("renders the Arabic operations overview with KPIs and finance", () => {
    const html = renderToStaticMarkup(
      createElement(SuperAdminOverview, {
        liveUsers: 12840,
        liveActive7d: 642,
        liveUniversity: 2146,
        livePending: 1,
        liveRevenueHint: 186420,
        liveOrders: [
          {
            id: 11,
            amountCents: 4000,
            transferReference: "op-1234",
            status: "pending",
            provider: "instapay",
            createdAt: "2026-09-17T12:00:00.000Z",
            user: { name: "سارة عبد اللطيف", email: "sara@example.com" },
            plan: { name: "رفيق الغرفة" },
          },
        ],
        onAction: () => undefined,
        onOpenPayments: () => undefined,
        onReviewOrder: () => undefined,
      })
    );
    expect(html).toContain("مرحباً بك في لوحة تحكم المنصة");
    expect(html).toContain("المستخدمون الكلي");
    expect(html).toContain("حالة التحويلات");
    expect(html).toContain("ناس أبلغوا عن دفع الاشتراك");
    expect(html).toContain("سارة عبد اللطيف");
    expect(html).toContain("op-1234");
    expect(html).toContain("تأكيد");
    expect(html).toContain("منح وصول");
    expect(html).toContain("xl:grid-cols-4");
    expect(html).toContain("auto-rows-fr");
    expect(html).not.toContain("pexels.com");
  });

  it("shows zero live KPIs instead of demo floors", () => {
    const html = renderToStaticMarkup(
      createElement(SuperAdminOverview, {
        liveUsers: 0,
        liveActive7d: 0,
        liveUniversity: 0,
        livePending: 0,
        liveRevenueHint: 0,
        liveOrders: [],
        onAction: () => undefined,
        onOpenPayments: () => undefined,
        onReviewOrder: () => undefined,
      })
    );
    expect(html).toContain("٠");
    expect(html).not.toContain("١٢٬٨٤٠");
    expect(html).not.toContain("٦٤٢");
  });

  it("holds the boot mark in the page center, then releases the app", () => {
    // Two seconds end to end, down from five: the splash shows once per tab
    // session, so it is a greeting rather than a toll on every reload.
    expect(BOOT_HOLD_MS).toBe(1_400);
    expect(BOOT_READY_MS).toBe(2_000);
    expect(BOOT_FADE_MS).toBe(600);
    // The app must be reachable. This is the assertion that would have caught
    // the deadlock: the sequence has to end, and it has to end at "ready".
    expect(BOOT_READY_MS).toBeGreaterThan(BOOT_HOLD_MS);
    // The fragment assembly must finish before the fade starts, so its cycle
    // tracks the total rather than being set independently.
    expect(LOGO_CYCLE_MS).toBe(BOOT_READY_MS);
  });

  it("keeps operator routes independent from the student chrome", () => {
    expect(isOperatorPath("/admin")).toBe(true);
    expect(isOperatorPath("/admin/payments")).toBe(true);
    expect(isOperatorPath("/studio/home")).toBe(true);
    expect(isOperatorPath("/today")).toBe(false);
    expect(isOperatorPath("/")).toBe(false);
  });

  it("renders shared operator nav for dashboard and studio", async () => {
    const fs = await import("node:fs/promises");
    const source = await fs.readFile(
      new URL("../client/src/pages/super-admin/SuperAdminShell.tsx", import.meta.url),
      "utf8"
    );
    expect(source).toContain("استوديو المحتوى");
    expect(source).toContain("لوحة التشغيل");
    expect(source).toContain("فتح الموقع العام");
    expect(source).toContain("خروج");
    expect(source).not.toContain("العودة لتطبيق الطالب");
    expect(source).toContain('surface?: "admin" | "studio"');
  });
});
