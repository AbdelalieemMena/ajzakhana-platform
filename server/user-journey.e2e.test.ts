import "dotenv/config";
import { hasPostgresDatabase } from "./test-db";
import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { appRouter } from "./routers";
import { createContext } from "./_core/context";
import { createSessionToken } from "./_core/session";
import { COOKIE_NAME } from "@shared/const";
import { getDb, getUserByOpenId, upsertUser } from "./db";
import {
  academicProfiles,
  canvasCards,
  dailyTasks,
  dailyWorship,
  focusSessions,
  notificationPreferences,
  restSelections,
  subjectItems,
  subjects,
  users,
} from "../drizzle/schema";

const TEST_OPEN_ID = "e2e-local-user-ajzakhana";
const TEST_DATE = "2026-08-20";
const hasDatabase = hasPostgresDatabase();

async function createAuthenticatedCaller() {
  await upsertUser({
    openId: TEST_OPEN_ID,
    name: "Ajzakhana E2E User",
    email: "ajzakhana-e2e@example.test",
    loginMethod: "e2e",
    role: "user",
  });

  const token = await createSessionToken(TEST_OPEN_ID, { name: "Ajzakhana E2E User" });
  const req = { headers: { cookie: `${COOKIE_NAME}=${token}` } } as any;
  const res = { clearCookie: () => undefined } as any;
  const ctx = await createContext({ req, res, info: {} } as any);
  return appRouter.createCaller(ctx);
}

async function cleanupTestData() {
  const db = await getDb();
  if (!db) return;
  const user = await getUserByOpenId(TEST_OPEN_ID);
  if (!user) return;

  await db.delete(canvasCards).where(eq(canvasCards.userId, user.id));
  await db.delete(restSelections).where(eq(restSelections.userId, user.id));
  await db.delete(focusSessions).where(eq(focusSessions.userId, user.id));
  await db.delete(subjectItems).where(eq(subjectItems.userId, user.id));
  await db.delete(subjects).where(eq(subjects.userId, user.id));
  await db.delete(dailyTasks).where(eq(dailyTasks.userId, user.id));
  await db.delete(dailyWorship).where(eq(dailyWorship.userId, user.id));
  await db.delete(notificationPreferences).where(eq(notificationPreferences.userId, user.id));
  await db.delete(academicProfiles).where(eq(academicProfiles.userId, user.id));
  await db.delete(users).where(eq(users.id, user.id));
}

afterEach(async () => {
  await cleanupTestData();
});

describe.skipIf(!hasDatabase)("authenticated user journey: auth + tRPC + database", () => {
  it("authenticates through a real session token and persists the core study journey", async () => {
    const caller = await createAuthenticatedCaller();

    const me = await caller.auth.me();
    expect(me?.openId).toBe(TEST_OPEN_ID);
    expect(me?.email).toBe("ajzakhana-e2e@example.test");

    const initialProfile = await caller.profile.getAcademic();
    expect(initialProfile).toBeNull();

    const savedProfile = await caller.profile.saveAcademic({
      college: "كلية الاختبار",
      department: "قسم البرمجة",
      academicYear: "الثالثة",
      semester: "الفصل الأول",
    });
    expect(savedProfile?.department).toBe("قسم البرمجة");
    expect((await caller.profile.getAcademic())?.college).toBe("كلية الاختبار");

    const savedPreferences = await caller.notifications.save({
      focusEnabled: true,
      focusTime: "09:30",
      prayerEnabled: true,
      prayerMinutesBefore: 10,
      locationCity: "Cairo",
      locationCountry: "Egypt",
      timezone: "Africa/Cairo",
    });
    expect(savedPreferences?.timezone).toBe("Africa/Cairo");
    expect((await caller.notifications.get())?.focusTime).toBe("09:30");

    const schedule = await caller.notifications.syncSchedule();
    expect(schedule.pendingDeployment).toBe(true);

    await caller.product.study.addSubject({ title: "مادة اختبار التكامل", color: "#8e607c" });
    const subjectsAfterCreate = await caller.product.study.list();
    expect(subjectsAfterCreate).toHaveLength(1);
    const subjectId = subjectsAfterCreate[0]!.id;

    await caller.product.study.addItem({
      subjectId,
      title: "محاضرة التكامل",
      itemType: "lecture",
      scheduledFor: new Date(`${TEST_DATE}T10:00:00.000Z`),
    });
    const subjectsWithItem = await caller.product.study.list();
    expect(subjectsWithItem[0]!.items).toHaveLength(1);
    const subjectItemId = subjectsWithItem[0]!.items[0]!.id;

    await caller.product.today.addTask({
      dateKey: TEST_DATE,
      title: "تنفيذ رحلة المستخدم",
      prayerAnchor: "anytime",
    });
    await caller.product.today.saveWorship({
      dateKey: TEST_DATE,
      fajrDone: true,
      dhuhrDone: false,
      asrDone: false,
      maghribDone: false,
      ishaDone: false,
      wirdPages: 4,
    });
    await caller.product.today.addFocus({
      subjectId,
      subjectItemId,
      goal: "التحقق من تكامل tRPC",
      durationMinutes: 25,
    });

    const today = await caller.product.today.get({ dateKey: TEST_DATE });
    expect(today.tasks.some(task => task.title === "تنفيذ رحلة المستخدم")).toBe(true);
    expect(today.worship.wirdPages).toBe(4);
    expect(today.sessions.some(session => session.goal === "التحقق من تكامل tRPC")).toBe(true);

    await caller.product.rest.choose({ activityKey: "breathe" });
    expect((await caller.product.rest.recent())[0]?.activityKey).toBe("breathe");

    await caller.product.canvas.add({
      title: "بطاقة اختبار",
      content: "بيانات محفوظة عبر tRPC",
      cardType: "note",
      color: "cream",
    });
    expect((await caller.product.canvas.list())[0]?.title).toBe("بطاقة اختبار");
  });

  it("rejects protected data access without a session", async () => {
    const caller = appRouter.createCaller({
      req: { headers: {} } as any,
      res: {} as any,
      user: null,
    });

    await expect(caller.profile.getAcademic()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.product.study.list()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
