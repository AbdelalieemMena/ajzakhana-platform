import { readFileSync } from "node:fs";
import { createElement } from "react";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";
import {
  ALERT_POLL_FLOOR_MS,
  ALERT_POLL_INTERVAL_MS,
  ALERT_SOUND_URL,
  alertStorageKey,
  mergeSeen,
  respectsPollFloor,
  unseenAlerts,
  type AlertItem,
} from "../shared/alerts";

const harness = vi.hoisted(() => ({
  memory: null as null | {
    store: Record<string, Array<Record<string, unknown>>>;
    db: unknown;
    reset: () => void;
    seedUser: (row: Record<string, unknown>) => Record<string, unknown>;
    seedPlan: (row: Record<string, unknown>) => Record<string, unknown>;
    seedPaymentMethod: (row: Record<string, unknown>) => Record<string, unknown>;
  },
}));

vi.mock("./db", async () => {
  const { createPaymentMemory } = await import("./payment-path.memory");
  harness.memory = createPaymentMemory();
  return { getDb: async () => harness.memory!.db };
});

import { appRouter } from "./routers";
import AlertBell from "../client/src/components/AlertBell";

type Memory = NonNullable<typeof harness.memory>;

function context(user: { id: number; email: string; role: "admin" | "user" }): TrpcContext {
  const now = new Date();
  return {
    user: {
      id: user.id,
      openId: `open-${user.id}`,
      name: user.email,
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

function seed(memory: Memory) {
  memory.seedPaymentMethod({ provider: "instapay", displayName: "InstaPay", accountNumber: "01154061733", isEnabled: true });
  memory.seedUser({ id: 1, email: "admin@example.com", name: "مشرف", role: "admin" });
  memory.seedUser({ id: 7, email: "student@example.com", name: "طالب", role: "user" });
  memory.seedUser({ id: 8, email: "other@example.com", name: "طالب آخر", role: "user" });
  memory.seedPlan({ id: 1, slug: "individual-monthly", name: "رفيق الغرفة", priceCents: 4000, durationDays: 30, kind: "individual", seatLimit: 1 });
}

const item = (id: string): AlertItem => ({ id, title: "عنوان", detail: "تفصيل", at: "2026-11-02T10:00:00.000Z" });

describe("alert bell", () => {
  beforeEach(() => {
    harness.memory?.reset();
    vi.useRealTimers();
    (globalThis as unknown as { React: typeof React }).React = React;
  });

  it("NFR-PRF-03 keeps both bells at or above the ten-second floor", () => {
    expect(ALERT_POLL_FLOOR_MS).toBe(10_000);
    expect(respectsPollFloor(ALERT_POLL_INTERVAL_MS)).toBe(true);
    expect(respectsPollFloor(9_999)).toBe(false);
    // Both surfaces poll through the shared constant, not a number of their own.
    for (const file of ["../client/src/pages/AdminDashboard.tsx", "../client/src/pages/Profile.tsx"]) {
      const source = readFileSync(new URL(file, import.meta.url), "utf8");
      expect(source).toContain("refetchInterval: ALERT_POLL_INTERVAL_MS");
      expect(source).toContain('from "@shared/alerts"');
    }
  });

  it("NFR-CST-01 introduces no push provider and bundles its own sound", () => {
    const bell = readFileSync(new URL("../client/src/components/AlertBell.tsx", import.meta.url), "utf8");
    // Same-origin asset, committed to the repository.
    expect(ALERT_SOUND_URL).toBe("/sounds/alert.wav");
    expect(readFileSync(new URL("../client/public/sounds/alert.wav", import.meta.url)).byteLength).toBeGreaterThan(1000);
    for (const forbidden of [/https?:\/\//, /showNotification/, /pushManager/, /firebase/i, /onesignal/i, /twilio/i]) {
      expect(bell).not.toMatch(forbidden);
    }
  });

  it("counts only what has not been seen, and keeps live ids when merging", () => {
    const items = [item("a"), item("b")];
    expect(unseenAlerts(items, []).map((entry) => entry.id)).toEqual(["a", "b"]);
    expect(unseenAlerts(items, ["a"]).map((entry) => entry.id)).toEqual(["b"]);
    const merged = mergeSeen(["old"], items);
    expect(merged).toContain("a");
    expect(merged).toContain("b");
    expect(merged).toContain("old");
    // Nothing still live may be dropped, or it would announce itself twice.
    expect(mergeSeen(Array.from({ length: 250 }, (_, index) => `x${index}`), items, 200)).toEqual(
      expect.arrayContaining(["a", "b"])
    );
    expect(alertStorageKey("admin", 1, "seen")).toBe("ajzakhana-alert-seen-admin-1");
    expect(alertStorageKey("student", 7, "muted")).toBe("ajzakhana-alert-muted-student-7");
  });

  it("FR-ADM-01 raises the badge for a new pending order and goes quiet once seen", async () => {
    const memory = harness.memory!;
    seed(memory);
    const admin = appRouter.createCaller(context({ id: 1, email: "admin@example.com", role: "admin" }));
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    expect(await admin.business.alerts.admin()).toEqual([]);

    await student.business.checkout.submit({ planId: 1, provider: "instapay", transferReference: "op-bell-1" });
    const alerts = await admin.business.alerts.admin();
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.id).toBe("order-pending-1");
    expect(alerts[0]?.title).toContain("بانتظار المراجعة");
    expect(alerts[0]?.detail).toContain("op-bell-1");

    const unread = renderToStaticMarkup(
      createElement(AlertBell, { scope: "admin" as const, viewerId: 1, items: alerts, label: "تحويلات جديدة", emptyLabel: "لا تحويلات جديدة", onOpen: () => undefined })
    );
    expect(unread).toContain('data-alert-count="1"');
    expect(unread).toContain("تحويلات جديدة: 1");

    const quiet = renderToStaticMarkup(
      createElement(AlertBell, { scope: "admin" as const, viewerId: 1, items: [], label: "تحويلات جديدة", emptyLabel: "لا تحويلات جديدة", onOpen: () => undefined })
    );
    expect(quiet).toContain('data-alert-count="0"');
    expect(quiet).toContain("لا تحويلات جديدة");

    // Reviewing it takes it out of the queue, so the feed empties on its own.
    await admin.business.admin.reviewOrder({ id: 1, decision: "confirmed" });
    expect(await admin.business.alerts.admin()).toEqual([]);
  });

  it("FR-ADM-01 keeps the queue feed away from a student session", async () => {
    const memory = harness.memory!;
    seed(memory);
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    await expect(student.business.alerts.admin()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("tells a student their own order was confirmed, then that another was rejected", async () => {
    const memory = harness.memory!;
    seed(memory);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-02T12:00:00+02:00"));
    const admin = appRouter.createCaller(context({ id: 1, email: "admin@example.com", role: "admin" }));
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));

    const submitted = await student.business.checkout.submit({ planId: 1, provider: "instapay", transferReference: "op-mine" });
    // Still pending: nothing to tell them yet.
    expect(await student.business.alerts.mine()).toEqual([]);

    await admin.business.admin.reviewOrder({ id: submitted.id, decision: "confirmed" });
    const confirmed = await student.business.alerts.mine();
    expect(confirmed).toHaveLength(1);
    expect(confirmed[0]?.id).toBe("order-1-confirmed");
    expect(confirmed[0]?.title).toContain("تم تأكيد تحويلك");

    const second = await student.business.checkout.submit({ planId: 1, provider: "instapay", transferReference: "op-mine-2" });
    await admin.business.admin.reviewOrder({ id: second.id, decision: "rejected", note: "الرقم غير مطابق" });
    const both = await student.business.alerts.mine();
    expect(both.map((entry) => entry.id).sort()).toEqual(["order-1-confirmed", "order-2-rejected"]);
    expect(both.find((entry) => entry.id === "order-2-rejected")?.title).toContain("لم يُقبل");
    // A decision carries its own id, so a bell that already saw the pending
    // order still announces the outcome.
    expect(unseenAlerts(both, ["order-pending-2"]).map((entry) => entry.id)).toContain("order-2-rejected");
  });

  it("tells a student about a grant issued to them", async () => {
    const memory = harness.memory!;
    seed(memory);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-02T12:00:00+02:00"));
    const admin = appRouter.createCaller(context({ id: 1, email: "admin@example.com", role: "admin" }));
    const student = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    await admin.business.admin.grantAccess({
      userId: 7,
      planId: null,
      startsAt: new Date("2026-11-02T12:00:00+02:00"),
      expiresAt: new Date("2026-12-02T12:00:00+02:00"),
      note: "منحة أجزخانة",
      source: "grant",
    });
    const alerts = await student.business.alerts.mine();
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.id).toBe("grant-1");
    expect(alerts[0]?.title).toContain("منحة أجزخانة");
  });

  it("never lets one student's activity reach another student's bell", async () => {
    const memory = harness.memory!;
    seed(memory);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-02T12:00:00+02:00"));
    const admin = appRouter.createCaller(context({ id: 1, email: "admin@example.com", role: "admin" }));
    const owner = appRouter.createCaller(context({ id: 7, email: "student@example.com", role: "user" }));
    const bystander = appRouter.createCaller(context({ id: 8, email: "other@example.com", role: "user" }));

    const submitted = await owner.business.checkout.submit({ planId: 1, provider: "instapay", transferReference: "op-private" });
    await admin.business.admin.reviewOrder({ id: submitted.id, decision: "confirmed" });
    await admin.business.admin.grantAccess({
      userId: 7,
      planId: null,
      startsAt: new Date("2026-11-02T12:00:00+02:00"),
      expiresAt: new Date("2026-12-02T12:00:00+02:00"),
      note: "منحة أجزخانة",
      source: "grant",
    });

    expect((await owner.business.alerts.mine()).length).toBeGreaterThan(0);
    expect(await bystander.business.alerts.mine()).toEqual([]);
  });
});
