import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BOOT_FADE_MS, BOOT_HOLD_MS, BOOT_READY_MS, LOGO_CYCLE_MS } from "../shared/brandMotion";
import { parseSuperAdminSection, SUPER_ADMIN_GROUPS } from "../shared/superAdmin";
import SuperAdminOverview from "../client/src/pages/super-admin/Overview";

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
        livePending: 14,
        liveRevenueHint: 186420,
        onAction: () => undefined,
        onOpenPayments: () => undefined,
      })
    );
    expect(html).toContain("مرحباً بك في لوحة تحكم المنصة");
    expect(html).toContain("إجمالي المستخدمين");
    expect(html).toContain("حالة المدفوعات");
    expect(html).toContain("قيد المراجعة");
    expect(html).toContain("رقم العملية");
    expect(html).toContain("منح وصول");
    expect(html).toContain("xl:grid-cols-4");
    expect(html).toContain("auto-rows-fr");
    expect(html).not.toContain("pexels.com");
  });

  it("holds the boot mark in the page center for five seconds", () => {
    expect(BOOT_HOLD_MS).toBe(4_680);
    expect(BOOT_READY_MS).toBe(5_000);
    expect(BOOT_FADE_MS).toBe(320);
    expect(LOGO_CYCLE_MS).toBe(5_000);
  });
});
