import "dotenv/config";
import { hasPostgresDatabase } from "./test-db";
import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { appRouter } from "./routers";
import { createContext } from "./_core/context";
import { createSessionToken } from "./_core/session";
import { COOKIE_NAME } from "@shared/const";
import { getDb, getUserByOpenId, upsertUser } from "./db";
import { users } from "../drizzle/schema";

const DATE_KEY = "2026-08-21";
const OPEN_IDS = ["e2e-isolation-user-a", "e2e-isolation-user-b", "e2e-isolation-user-c"] as const;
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
  // All user-owned records and room memberships use ON DELETE CASCADE.
  // One root delete avoids dozens of remote DB round-trips in this E2E cleanup.
  await db.delete(users).where(eq(users.id, user.id));
}

afterEach(async () => {
  for (const openId of OPEN_IDS) await cleanup(openId);
});

describe.skipIf(!hasDatabase)("E2E data isolation between authenticated users", () => {
  it("does not expose or mutate user A data through user B procedures", async () => {
    const userA = await callerFor(OPEN_IDS[0]);
    const userB = await callerFor(OPEN_IDS[1]);

    await userA.profile.saveAcademic({ college: "كلية أ", department: "قسم أ", academicYear: "الثالثة", semester: "الأول" });
    await userA.notifications.save({ focusEnabled: true, focusTime: "08:00", prayerEnabled: true, prayerMinutesBefore: 10, timezone: "Africa/Cairo" });
    await userA.product.today.addTask({ dateKey: DATE_KEY, title: "مهمة المستخدم أ", prayerAnchor: "anytime" });
    await userA.product.study.addSubject({ title: "مادة المستخدم أ", color: "#8e607c" });
    const aSubject = (await userA.product.study.list())[0]!;
    await userA.product.study.addItem({ subjectId: aSubject.id, title: "عنصر خاص بالمستخدم أ", itemType: "lecture" });
    const aSubjectItem = (await userA.product.study.list())[0]!.items[0]!;
    await userA.product.canvas.add({ title: "بطاقة المستخدم أ", content: "محتوى خاص", cardType: "note", color: "cream" });
    const createdRoom = await userA.product.rooms.create({ subjectId: aSubject.id, title: "غرفة مادة أ", goal: "مراجعة المحاضرة الأولى" });
    expect((await userA.product.rooms.list())[0]?.myRole).toBe("owner");
    await userA.product.rest.choose({ activityKey: "breathe" });

    const aToday = await userA.product.today.get({ dateKey: DATE_KEY });
    const aSubjects = await userA.product.study.list();
    const aCards = await userA.product.canvas.list();
    expect(aToday.tasks).toHaveLength(1);
    expect(aSubjects).toHaveLength(1);
    expect(aCards).toHaveLength(1);

    const bToday = await userB.product.today.get({ dateKey: DATE_KEY });
    expect(bToday.tasks).toHaveLength(0);
    expect((await userB.profile.getAcademic())).toBeNull();
    expect((await userB.notifications.get())).toBeNull();
    expect(await userB.product.study.list()).toHaveLength(0);
    expect(await userB.product.rest.recent()).toHaveLength(0);
    expect(await userB.product.canvas.list()).toHaveLength(0);
    expect(await userB.product.rooms.list()).toHaveLength(0);
    await expect(userB.product.rooms.create({ subjectId: aSubject.id, title: "غرفة دخيلة", goal: "محاولة" })).rejects.toThrow("Subject not found");
    await userB.product.rooms.join({ inviteCode: createdRoom.inviteCode });
    expect((await userB.product.rooms.list())[0]?.myRole).toBe("member");

    const userC = await callerFor(OPEN_IDS[2]);
    await expect(userC.product.rooms.activeSession({ roomId: createdRoom.id })).rejects.toThrow("Study room membership required");
    const sharedSession = await userB.product.rooms.createSession({ roomId: createdRoom.id, goal: "حل مسائل مشتركة", durationMinutes: 5 });
    await userB.product.rooms.startSession({ roomId: createdRoom.id, sessionId: sharedSession.id });
    await userB.product.rooms.pauseSession({ roomId: createdRoom.id, sessionId: sharedSession.id });
    const resumed = await userA.product.rooms.resumeSession({ roomId: createdRoom.id, sessionId: sharedSession.id });
    expect(resumed.status).toBe("running");
    expect((await userB.product.profile.summary()).totals.roomSessions).toBe(0);
    expect((await userC.product.profile.summary()).totals).toMatchObject({ personalSessions: 0, roomSessions: 0, completedTasks: 0 });
    await userA.product.rooms.completeSession({ roomId: createdRoom.id, sessionId: sharedSession.id });
    expect((await userB.product.profile.summary()).totals.roomSessions).toBe(1);

    await expect(userB.product.today.toggleTask({ id: aToday.tasks[0]!.id })).rejects.toThrow("Task not found");
    await expect(userB.product.study.toggleItem({ id: aSubjectItem.id })).rejects.toThrow("Study item not found");
    await userB.product.canvas.remove({ id: aCards[0]!.id });
    await userB.product.canvas.reorder({ id: aCards[0]!.id, direction: "down" });
    await userB.product.rooms.leave({ roomId: (await userB.product.rooms.list())[0]!.id });
    expect(await userB.product.rooms.list()).toHaveLength(0);

    expect((await userA.product.today.get({ dateKey: DATE_KEY })).tasks[0]!.isDone).toBe(false);
    expect((await userA.product.canvas.list())[0]!.title).toBe("بطاقة المستخدم أ");
  }, 90_000);
});
