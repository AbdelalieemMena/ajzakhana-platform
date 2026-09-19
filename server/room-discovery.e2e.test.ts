import "dotenv/config";
import { hasPostgresDatabase } from "./test-db";
import { afterEach, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { appRouter } from "./routers";
import { createContext } from "./_core/context";
import { createSessionToken } from "./_core/session";
import { COOKIE_NAME } from "@shared/const";
import { getDb, getUserByOpenId, upsertUser } from "./db";
import { academicProfiles, studyRoomMembers, studyRooms, subjects, users } from "../drizzle/schema";

// Three students: two share a college and department, the third is elsewhere.
const PEOPLE = {
  leader: { openId: "e2e-rooms-leader", name: "قائد الدفعة", college: "كلية الهندسة", department: "حاسبات", academicYear: "الثالثة" },
  classmate: { openId: "e2e-rooms-classmate", name: "زميل الدفعة", college: "كلية الهندسة", department: "حاسبات", academicYear: "الثالثة" },
  outsider: { openId: "e2e-rooms-outsider", name: "طالب كلية أخرى", college: "كلية الطب", department: "بشري", academicYear: "الثالثة" },
} as const;

const hasDatabase = hasPostgresDatabase();

async function callerFor(person: (typeof PEOPLE)[keyof typeof PEOPLE]) {
  await upsertUser({
    openId: person.openId,
    name: person.name,
    email: `${person.openId}@example.test`,
    loginMethod: "e2e",
    role: "user",
  });
  const user = await getUserByOpenId(person.openId);
  const db = await getDb();
  if (user && db) {
    await db.delete(academicProfiles).where(eq(academicProfiles.userId, user.id));
    await db.insert(academicProfiles).values({
      userId: user.id,
      college: person.college,
      department: person.department,
      academicYear: person.academicYear,
      semester: "الأول",
    });
  }
  const token = await createSessionToken(person.openId, { name: person.name });
  const req = { headers: { cookie: `${COOKIE_NAME}=${token}` } } as any;
  const res = { clearCookie: () => undefined } as any;
  return { caller: appRouter.createCaller(await createContext({ req, res, info: {} } as any)), userId: user!.id };
}

async function cleanup() {
  const db = await getDb();
  if (!db) return;
  for (const person of Object.values(PEOPLE)) {
    const user = await getUserByOpenId(person.openId);
    if (!user) continue;
    const owned = await db.select({ id: studyRooms.id }).from(studyRooms).where(eq(studyRooms.ownerId, user.id));
    const ids = owned.map((room) => room.id);
    if (ids.length) await db.delete(studyRooms).where(inArray(studyRooms.id, ids));
    await db.delete(studyRoomMembers).where(eq(studyRoomMembers.userId, user.id));
    await db.delete(subjects).where(eq(subjects.userId, user.id));
    await db.delete(academicProfiles).where(eq(academicProfiles.userId, user.id));
    await db.delete(users).where(eq(users.id, user.id));
  }
}

afterEach(async () => {
  await cleanup();
});

describe.skipIf(!hasDatabase)("room labels, shared goals, and college-scoped discovery", () => {
  it("creates a room with labels, edits them, and shows them on the list", async () => {
    const { caller } = await callerFor(PEOPLE.leader);
    const subject = await caller.product.study.addSubject({ title: "تحليل الخوارزميات" });

    const room = await caller.product.rooms.create({
      subjectId: subject.id!,
      roomType: "course",
      title: "غرفة الخوارزميات",
      goal: "إنهاء الفصل الثالث",
      // Duplicated and padded on purpose: normalization is the contract.
      labels: ["هندسة", " هندسة ", "امتحان نهائي"],
    });

    const listed = await caller.product.rooms.list();
    const created = listed.find((entry) => entry.id === room.id);
    expect(created?.labels).toEqual(["هندسة", "امتحان نهائي"]);
    expect((await caller.product.rooms.get({ roomId: room.id })).labels).toEqual(["هندسة", "امتحان نهائي"]);

    await caller.product.rooms.setLabels({ roomId: room.id, labels: ["مشروع تخرج"] });
    expect((await caller.product.rooms.get({ roomId: room.id })).labels).toEqual(["مشروع تخرج"]);

    // Clearing them is allowed; a room does not have to declare a specialization.
    await caller.product.rooms.setLabels({ roomId: room.id, labels: [] });
    expect((await caller.product.rooms.get({ roomId: room.id })).labels).toEqual([]);
  });

  it("shows goals and the member count to every member, not only the creator", async () => {
    const leader = await callerFor(PEOPLE.leader);
    const classmate = await callerFor(PEOPLE.classmate);
    const subject = await leader.caller.product.study.addSubject({ title: "ميكانيكا" });
    const room = await leader.caller.product.rooms.create({
      subjectId: subject.id!,
      roomType: "course",
      title: "غرفة الميكانيكا",
      goal: "حل مسائل الفصل الأول",
    });
    const { inviteCode } = (await leader.caller.product.rooms.get({ roomId: room.id })) as { inviteCode: string };

    await classmate.caller.product.rooms.join({ inviteCode });

    // Both see two members, and the count is not the creator's private view.
    expect((await leader.caller.product.rooms.get({ roomId: room.id })).memberCount).toBe(2);
    expect((await classmate.caller.product.rooms.get({ roomId: room.id })).memberCount).toBe(2);

    // A goal added by the member is visible to the leader, and the other way round.
    await classmate.caller.product.rooms.addGoal({ roomId: room.id, title: "مراجعة المحاضرة الرابعة" });
    const leaderView = await leader.caller.product.rooms.get({ roomId: room.id });
    expect(leaderView.goals.map((goal) => goal.title)).toContain("مراجعة المحاضرة الرابعة");

    // And a completion by one member is what the other sees.
    const target = leaderView.goals.find((goal) => goal.title === "مراجعة المحاضرة الرابعة")!;
    await leader.caller.product.rooms.toggleGoal({ roomId: room.id, goalId: target.id });
    const classmateView = await classmate.caller.product.rooms.get({ roomId: room.id });
    expect(classmateView.goals.find((goal) => goal.id === target.id)?.isDone).toBe(true);
    expect(classmateView.completedGoalCount).toBe(leaderView.completedGoalCount + 1);
  });

  it("suggests a classmate's room, hides another college's, and still refuses entry", async () => {
    const leader = await callerFor(PEOPLE.leader);
    const classmate = await callerFor(PEOPLE.classmate);
    const outsider = await callerFor(PEOPLE.outsider);

    const leaderSubject = await leader.caller.product.study.addSubject({ title: "قواعد بيانات" });
    const room = await leader.caller.product.rooms.create({
      subjectId: leaderSubject.id!,
      roomType: "course",
      title: "غرفة قواعد البيانات",
      goal: "مراجعة الفصل الثاني",
      labels: ["حاسبات"],
    });

    const outsiderSubject = await outsider.caller.product.study.addSubject({ title: "تشريح" });
    const foreignRoom = await outsider.caller.product.rooms.create({
      subjectId: outsiderSubject.id!,
      roomType: "course",
      title: "غرفة التشريح",
      goal: "مراجعة الجهاز العصبي",
    });

    const suggestions = await classmate.caller.product.rooms.suggested();
    const ids = suggestions.rooms.map((entry) => entry.id);
    expect(ids).toContain(room.id);
    // Strictly same college: the other college's room is not offered.
    expect(ids).not.toContain(foreignRoom.id);

    const suggestion = suggestions.rooms.find((entry) => entry.id === room.id)!;
    expect(suggestion.labels).toEqual(["حاسبات"]);
    expect(suggestion.memberCount).toBe(1);
    // Seeing is not entering: nothing in the payload is a way in.
    expect(suggestion).not.toHaveProperty("inviteCode");
    expect(JSON.stringify(suggestions)).not.toContain("inviteCode");

    // And the room itself stays shut until the normal join step happens.
    await expect(classmate.caller.product.rooms.get({ roomId: room.id })).rejects.toThrow();
    await expect(classmate.caller.product.rooms.addGoal({ roomId: room.id, title: "محاولة" })).rejects.toThrow();

    // The outsider is offered nothing of ours, in either direction.
    expect((await outsider.caller.product.rooms.suggested()).rooms.map((entry) => entry.id)).not.toContain(room.id);

    // Joining still works exactly as before, through the code.
    const { inviteCode } = (await leader.caller.product.rooms.get({ roomId: room.id })) as { inviteCode: string };
    await classmate.caller.product.rooms.join({ inviteCode });
    expect((await classmate.caller.product.rooms.get({ roomId: room.id })).id).toBe(room.id);

    // Once joined it is one of theirs, so it drops out of the suggestions.
    expect((await classmate.caller.product.rooms.suggested()).rooms.map((entry) => entry.id)).not.toContain(room.id);
  });

  it("asks a student without an academic profile to complete it rather than guessing", async () => {
    const { caller, userId } = await callerFor(PEOPLE.classmate);
    const db = await getDb();
    await db!.delete(academicProfiles).where(eq(academicProfiles.userId, userId));
    const suggestions = await caller.product.rooms.suggested();
    expect(suggestions.reason).toBe("no_profile");
    expect(suggestions.rooms).toEqual([]);
  });
});
