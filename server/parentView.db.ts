// Features 7 and 9: room resources, and the read-only parent link.
//
// The parent view is the only surface in this app that answers without a
// session, so what it may say is defined narrowly and in one place: a first
// name and a handful of counts. No email, no room names, no task titles, no
// worship detail. A parent asked for reassurance, not a transcript — and the
// student is a young adult who shared a link, not a file.
import { and, desc, eq, gte } from "drizzle-orm";

import { getDb } from "./db.js";
import {
  dailyTasks,
  focusSessions,
  parentViewTokens,
  roomResources,
  studyRoomMembers,
  users,
} from "../drizzle/schema.js";
import { cairoDateKey } from "../shared/roomCohort.js";
import { streakFromActiveDays } from "../shared/telegram.js";
import { isSafeResourceUrl } from "../shared/resources.js";

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  return db;
}

// ---------------------------------------------------------------------------
// Feature 7 — room resources
// ---------------------------------------------------------------------------

async function assertRoomMember(userId: number, roomId: number) {
  const db = await requireDb();
  const membership = (await db.select().from(studyRoomMembers)
    .where(and(eq(studyRoomMembers.roomId, roomId), eq(studyRoomMembers.userId, userId)))
    .limit(1))[0];
  if (!membership) throw new Error("لست عضوًا في هذه الغرفة.");
  return membership;
}

export async function addResource(input: {
  userId: number;
  roomId: number;
  title: string;
  url: string;
  type?: string;
}) {
  await assertRoomMember(input.userId, input.roomId);
  // Refused here as well as in the schema: a room resource is a link other
  // students will click, so a javascript: or data: URL would make one member
  // able to run script in another's session.
  if (!isSafeResourceUrl(input.url)) throw new Error("الرابط لازم يبدأ بـ http أو https.");
  const db = await requireDb();
  const inserted = await db.insert(roomResources).values({
    roomId: input.roomId,
    addedByUserId: input.userId,
    title: input.title.trim(),
    url: input.url.trim(),
    type: input.type ?? "link",
  }).returning({ id: roomResources.id });
  return { id: inserted[0]?.id ?? null };
}

export async function listResources(userId: number, roomId: number) {
  await assertRoomMember(userId, roomId);
  const db = await requireDb();
  return db.select({
    id: roomResources.id,
    title: roomResources.title,
    url: roomResources.url,
    type: roomResources.type,
    createdAt: roomResources.createdAt,
    addedByUserId: roomResources.addedByUserId,
    addedByName: users.name,
  })
    .from(roomResources)
    .innerJoin(users, eq(roomResources.addedByUserId, users.id))
    .where(eq(roomResources.roomId, roomId))
    .orderBy(desc(roomResources.createdAt));
}

/** Only the member who added it, so a room cannot edit its own history. */
export async function deleteResource(userId: number, resourceId: number) {
  const db = await requireDb();
  const deleted = await db.delete(roomResources)
    .where(and(eq(roomResources.id, resourceId), eq(roomResources.addedByUserId, userId)))
    .returning({ id: roomResources.id });
  if (!deleted.length) throw new Error("تقدر تحذف المصادر اللي أضفتها أنت فقط.");
  return { id: resourceId };
}

// ---------------------------------------------------------------------------
// Feature 9 — parent view
// ---------------------------------------------------------------------------

export async function createParentToken(userId: number, token: string, label?: string | null) {
  const db = await requireDb();
  const inserted = await db.insert(parentViewTokens).values({
    userId,
    token,
    label: label?.trim() || "ولي الأمر",
  }).returning({ id: parentViewTokens.id, createdAt: parentViewTokens.createdAt });
  return { id: inserted[0]?.id ?? null, token, createdAt: inserted[0]?.createdAt ?? null };
}

/** The student's own links. The token value is returned so they can copy it. */
export async function listParentTokens(userId: number) {
  const db = await requireDb();
  return db.select().from(parentViewTokens)
    .where(eq(parentViewTokens.userId, userId))
    .orderBy(desc(parentViewTokens.createdAt));
}

export async function revokeParentToken(userId: number, tokenId: number) {
  const db = await requireDb();
  // Deleted, not flagged: a revoked link has to stop working.
  const deleted = await db.delete(parentViewTokens)
    .where(and(eq(parentViewTokens.id, tokenId), eq(parentViewTokens.userId, userId)))
    .returning({ id: parentViewTokens.id });
  if (!deleted.length) throw new Error("هذا الرابط غير متاح لحسابك.");
  return { id: tokenId };
}

export type ParentSnapshot = {
  firstName: string;
  streak: number;
  tasksThisWeek: number;
  studyHoursThisWeek: number;
  roomCount: number;
  lastActiveDate: string | null;
};

/**
 * Everything the public page may show, and nothing else.
 *
 * Returns null for an unknown token rather than throwing, so the route can
 * answer 404 the same way for a revoked link and a guessed one — a different
 * response would confirm that a token had once existed.
 */
export async function getParentSnapshot(token: string): Promise<ParentSnapshot | null> {
  const db = await getDb();
  if (!db) return null;

  const row = (await db.select().from(parentViewTokens)
    .where(eq(parentViewTokens.token, token)).limit(1))[0];
  if (!row) return null;

  const student = (await db.select({ id: users.id, name: users.name })
    .from(users).where(eq(users.id, row.userId)).limit(1))[0];
  if (!student) return null;

  const today = cairoDateKey();
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);
  const weekAgoKey = cairoDateKey(weekAgo);
  const windowStart = new Date(Date.now() - 60 * 86_400_000);

  const [tasks, focus, rooms] = await Promise.all([
    db.select({ dateKey: dailyTasks.dateKey }).from(dailyTasks)
      .where(and(eq(dailyTasks.userId, student.id), eq(dailyTasks.isDone, true), gte(dailyTasks.dateKey, weekAgoKey))),
    db.select({ completedAt: focusSessions.completedAt, durationMinutes: focusSessions.durationMinutes })
      .from(focusSessions)
      .where(and(eq(focusSessions.userId, student.id), gte(focusSessions.completedAt, windowStart))),
    db.select({ id: studyRoomMembers.id }).from(studyRoomMembers)
      .where(eq(studyRoomMembers.userId, student.id)),
  ]);

  const thisWeekFocus = focus.filter((row2) => cairoDateKey(row2.completedAt) >= weekAgoKey);
  const activeDays = new Set<string>([
    ...tasks.map((t) => t.dateKey),
    ...focus.map((f) => cairoDateKey(f.completedAt)),
  ]);
  // Array.from rather than a spread: shared/ is client-aliased and the client
  // tsconfig targets below es2015, where spreading a Set does not compile.
  const lastActive = Array.from(activeDays).sort().pop() ?? null;

  // Recorded so the student can see the link is being used — one of the few
  // honest signals that a shared credential is live.
  await db.update(parentViewTokens)
    .set({ lastViewedAt: new Date() })
    .where(eq(parentViewTokens.id, row.id));

  return {
    // First name only. A full name plus a live activity feed is more than a
    // link handed to one person should carry.
    firstName: (student.name ?? "").trim().split(/\s+/)[0] || "طالب",
    streak: streakFromActiveDays(activeDays, today),
    tasksThisWeek: tasks.length,
    studyHoursThisWeek: Math.round((thisWeekFocus.reduce((sum, f) => sum + f.durationMinutes, 0) / 60) * 10) / 10,
    roomCount: rooms.length,
    lastActiveDate: lastActive,
  };
}

