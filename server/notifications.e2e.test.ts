import "dotenv/config";
import { hasPostgresDatabase } from "./test-db";
import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { appRouter } from "./routers";
import { createContext } from "./_core/context";
import { createSessionToken } from "./_core/session";
import { COOKIE_NAME } from "@shared/const";
import { createReminderEvent, getNotificationPreference, getUserByOpenId, upsertUser } from "./db";
import { reminderEvents, users } from "../drizzle/schema";
import { getDb } from "./db";

const OPEN_IDS = ["e2e-notifications-user-a", "e2e-notifications-user-b"] as const;
const hasDatabase = hasPostgresDatabase();

async function callerFor(openId: string) {
  await upsertUser({ openId, name: openId, email: `${openId}@example.test`, loginMethod: "e2e", role: "user" });
  const token = await createSessionToken(openId, { name: openId });
  const ctx = await createContext({
    req: { headers: { cookie: `${COOKIE_NAME}=${token}` } } as any,
    res: {} as any,
    info: {},
  } as any);
  return appRouter.createCaller(ctx);
}

async function cleanup(openId: string) {
  const db = await getDb();
  if (!db) return;
  const user = await getUserByOpenId(openId);
  if (!user) return;
  await db.delete(reminderEvents).where(eq(reminderEvents.userId, user.id));
  await db.delete(users).where(eq(users.id, user.id));
}

afterEach(async () => {
  for (const openId of OPEN_IDS) await cleanup(openId);
});

describe.skipIf(!hasDatabase)("E2E advanced notifications", () => {
  it("isolates pending reminders and marks only the owner event as seen", async () => {
    const userA = await callerFor(OPEN_IDS[0]);
    const userB = await callerFor(OPEN_IDS[1]);

    await userA.notifications.save({
      focusEnabled: true,
      focusTime: "08:30",
      prayerEnabled: true,
      prayerMinutesBefore: 15,
      timezone: "Africa/Cairo",
    });
    const preference = await getNotificationPreference((await getUserByOpenId(OPEN_IDS[0]))!.id);
    expect(preference).toBeTruthy();

    await createReminderEvent({
      userId: preference!.userId,
      preferenceId: preference!.id,
      kind: "focus",
      title: "جلسة تركيز قادمة",
      content: "حان وقت الجلسة التي اخترتها.",
      dedupeKey: `e2e-focus-${Date.now()}`,
      scheduledFor: new Date(Date.now() + 60_000),
    });

    const pendingA = await userA.notifications.pending();
    expect(pendingA).toHaveLength(1);
    expect(pendingA[0]!.kind).toBe("focus");
    expect(await userB.notifications.pending()).toHaveLength(0);

    await userB.notifications.markSeen({ id: pendingA[0]!.id });
    expect((await userA.notifications.pending())).toHaveLength(1);

    await userA.notifications.markSeen({ id: pendingA[0]!.id });
    expect(await userA.notifications.pending()).toHaveLength(0);
  });
});
