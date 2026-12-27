import { and, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import { achievementShares, academicExams, academicProfiles, dailyTasks, favoriteSources, focusSessions, InsertUser, notificationPreferences, reminderEvents, roomNotificationEvents, studyRoomGoals, studyRoomMembers, studyRoomSessions, studyRooms, subjects, users } from "../drizzle/schema.js";
import { ENV } from './_core/env.js';
import { getAchievementDefinition, toPublicAchievementShare } from "../shared/achievements.js";
import { resolvePersistedRole } from "../shared/rootAdmin.js";
import { sanitizeShareToken } from "../shared/referrals.js";

// Neon over WebSockets rather than its HTTP driver: this codebase runs real
// transactions in business.db.ts and product.db.ts, and the HTTP driver cannot.
// Node has no global WebSocket in the versions this targets, so supply one.
neonConfig.webSocketConstructor = ws;

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(new Pool({ connectionString: process.env.DATABASE_URL }));
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// Confirms the database actually answers, rather than that a URL was supplied.
// Used by /api/health so an unreachable database is visible at a glance instead
// of surfacing later as "Database unavailable" on one feature at a time.
export async function pingDb(): Promise<"ok" | "unreachable" | "not-configured"> {
  if (!process.env.DATABASE_URL?.trim()) return "not-configured";
  try {
    const db = await getDb();
    if (!db) return "unreachable";
    await db.execute(sql`select 1`);
    return "ok";
  } catch {
    return "unreachable";
  }
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }

    const existing = (
      await db.select({ email: users.email, role: users.role, id: users.id }).from(users).where(eq(users.openId, user.openId)).limit(1)
    )[0];
    const persistedRole = resolvePersistedRole({
      requestedRole: user.role,
      email: user.email !== undefined ? user.email : existing?.email,
      openId: user.openId,
      ownerOpenId: ENV.ownerOpenId || null,
    });
    if (persistedRole === "admin" || user.role !== undefined) {
      values.role = persistedRole;
      updateSet.role = persistedRole;
    }

    if (!existing && user.referredByShareToken) {
      values.referredByShareToken = user.referredByShareToken;
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onConflictDoUpdate({ target: users.openId,
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user by email: database not available");
    return undefined;
  }
  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Sign-up. Unlike upsertUser this throws when the database is unavailable: a
// registration that quietly did nothing would hand out a session for an account
// that does not exist.
export async function createPasswordUser(input: {
  openId: string;
  email: string;
  name: string;
  passwordHash: string;
  // C-08: set from the ajzakhana_ref cookie when the visitor arrived through a
  // share link. Optional, and never a reason to fail a sign-up.
  referredByShareToken?: string | null;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const now = new Date();
  await db.insert(users).values({
    openId: input.openId,
    email: input.email,
    name: input.name,
    passwordHash: input.passwordHash,
    loginMethod: "password",
    // An owner email is an operator from the first sign-in, exactly as it was
    // under the previous provider.
    role: resolvePersistedRole({ requestedRole: "user", email: input.email }),
    referredByShareToken: sanitizeShareToken(input.referredByShareToken),
    lastSignedIn: now,
  });
}

export async function touchLastSignedIn(openId: string) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ lastSignedIn: new Date() }).where(eq(users.openId, openId));
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getAcademicProfile(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(academicProfiles).where(eq(academicProfiles.userId, userId)).limit(1);
  return result[0];
}

export async function saveAcademicProfile(input: {
  userId: number;
  userCategory?: "student" | "graduate";
  studentLevel?: "high_school" | "university" | null;
  university?: string | null;
  college: string;
  department: string;
  academicYear: string;
  semester: string;
  highSchoolTrack?: string | null;
  jobTitle?: string | null;
  workplace?: string | null;
  bio?: string | null;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const updateSet: Record<string, unknown> = {
    college: input.college,
    department: input.department,
    academicYear: input.academicYear,
    semester: input.semester,
  };
  const values: typeof academicProfiles.$inferInsert = {
    userId: input.userId,
    college: input.college,
    department: input.department,
    academicYear: input.academicYear,
    semester: input.semester,
  };
  if (input.userCategory !== undefined) {
    values.userCategory = input.userCategory;
    updateSet.userCategory = input.userCategory;
  }
  if (input.studentLevel !== undefined) {
    values.studentLevel = input.studentLevel;
    updateSet.studentLevel = input.studentLevel;
  }
  if (input.university !== undefined) {
    values.university = input.university;
    updateSet.university = input.university;
  }
  if (input.highSchoolTrack !== undefined) {
    values.highSchoolTrack = input.highSchoolTrack;
    updateSet.highSchoolTrack = input.highSchoolTrack;
  }
  if (input.jobTitle !== undefined) {
    values.jobTitle = input.jobTitle;
    updateSet.jobTitle = input.jobTitle;
  }
  if (input.workplace !== undefined) {
    values.workplace = input.workplace;
    updateSet.workplace = input.workplace;
  }
  if (input.bio !== undefined) {
    values.bio = input.bio;
    updateSet.bio = input.bio;
  }
  await db.insert(academicProfiles).values(values).onConflictDoUpdate({
    target: academicProfiles.userId,
    set: updateSet,
  });
  return getAcademicProfile(input.userId);
}

export async function getNotificationPreference(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(notificationPreferences).where(eq(notificationPreferences.userId, userId)).limit(1);
  return result[0];
}

export async function saveNotificationPreference(input: {
  userId: number;
  focusEnabled: boolean;
  focusTime?: string | null;
  prayerEnabled: boolean;
  prayerMinutesBefore: number;
  locationCity?: string | null;
  locationCountry?: string | null;
  timezone: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.insert(notificationPreferences).values(input).onConflictDoUpdate({ target: notificationPreferences.userId,
    set: {
      focusEnabled: input.focusEnabled,
      focusTime: input.focusTime ?? null,
      prayerEnabled: input.prayerEnabled,
      prayerMinutesBefore: input.prayerMinutesBefore,
      locationCity: input.locationCity ?? null,
      locationCountry: input.locationCountry ?? null,
      timezone: input.timezone,
    },
  });
  return getNotificationPreference(input.userId);
}

export async function getNotificationPreferenceByScheduleUid(scheduleCronTaskUid: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(notificationPreferences).where(eq(notificationPreferences.scheduleCronTaskUid, scheduleCronTaskUid)).limit(1);
  return result[0];
}

export async function setNotificationScheduleUid(userId: number, scheduleCronTaskUid: string | null) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(notificationPreferences).set({ scheduleCronTaskUid }).where(eq(notificationPreferences.userId, userId));
  return getNotificationPreference(userId);
}

export async function createReminderEvent(input: {
  userId: number;
  preferenceId: number;
  kind: string;
  title: string;
  content: string;
  dedupeKey: string;
  scheduledFor: Date;
}): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const inserted = await db
    .insert(reminderEvents)
    .values(input)
    .onConflictDoNothing({ target: reminderEvents.dedupeKey })
    .returning({ id: reminderEvents.id });
  return inserted.length > 0;
}

export async function getUnreadReminderEvents(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(reminderEvents).where(and(eq(reminderEvents.userId, userId), isNull(reminderEvents.seenAt))).orderBy(desc(reminderEvents.createdAt)).limit(10);
}

export async function markReminderEventSeen(userId: number, eventId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(reminderEvents).set({ seenAt: new Date() }).where(and(eq(reminderEvents.id, eventId), eq(reminderEvents.userId, userId)));
}

function localDateKey(value: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(value);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export async function createAcademicReminderEvents(input: { userId: number; preferenceId: number; timezone: string; now?: Date }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const now = input.now ?? new Date();
  const nextSevenDays = now.getTime() + 7 * 24 * 60 * 60 * 1000;
  const [examRows, goalRows] = await Promise.all([
    db.select({ exam: academicExams, subjectTitle: subjects.title }).from(academicExams)
      .innerJoin(subjects, and(eq(academicExams.subjectId, subjects.id), eq(academicExams.userId, subjects.userId)))
      .where(eq(academicExams.userId, input.userId)),
    db.select({ goal: studyRoomGoals, roomTitle: studyRooms.title, roomTelegramChatId: studyRooms.telegramChatId }).from(studyRoomMembers)
      .innerJoin(studyRoomGoals, eq(studyRoomMembers.roomId, studyRoomGoals.roomId))
      .innerJoin(studyRooms, eq(studyRoomGoals.roomId, studyRooms.id))
      .where(eq(studyRoomMembers.userId, input.userId)),
  ]);
  const createdEvents: Array<{
    kind: string;
    title: string;
    content: string;
    dedupeKey: string;
    scheduledFor: Date;
    roomTelegramChatId?: string | null;
  }> = [];
  for (const { exam, subjectTitle } of examRows) {
    const examTime = exam.scheduledFor.getTime();
    if (exam.status === "done" || examTime < now.getTime() || examTime > nextSevenDays) continue;
    const days = Math.max(1, Math.ceil((examTime - now.getTime()) / (24 * 60 * 60 * 1000)));
    const event = {
      kind: "exam_upcoming",
      title: `امتحان قادم: ${exam.title}`,
      content: `باقي ${days} ${days === 1 ? "يوم" : "أيام"} على امتحان ${subjectTitle}. حدد جلسة مراجعة قصيرة اليوم.`,
      dedupeKey: `academic:exam:${exam.id}:${localDateKey(now, input.timezone)}`,
      scheduledFor: exam.scheduledFor,
    };
    const inserted = await createReminderEvent({ userId: input.userId, preferenceId: input.preferenceId, ...event });
    if (inserted) createdEvents.push(event);
  }
  for (const { goal, roomTitle, roomTelegramChatId } of goalRows) {
    if (goal.isDone || !goal.dueAt || goal.dueAt.getTime() >= now.getTime()) continue;
    const event = {
      kind: "capstone_overdue",
      title: `هدف متأخر في ${roomTitle}`,
      content: `هدف «${goal.title}» تجاوز موعده. افتح الغرفة وحدد الخطوة التالية مع فريقك.`,
      dedupeKey: `academic:goal:${goal.id}:${localDateKey(now, input.timezone)}`,
      scheduledFor: goal.dueAt,
    };
    const inserted = await createReminderEvent({ userId: input.userId, preferenceId: input.preferenceId, ...event });
    if (inserted) createdEvents.push({ ...event, roomTelegramChatId });
  }
  return { created: createdEvents.length, events: createdEvents };
}

export async function getUnreadRoomNotificationEvents(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(roomNotificationEvents)
    .where(and(eq(roomNotificationEvents.recipientId, userId), isNull(roomNotificationEvents.seenAt)))
    .orderBy(desc(roomNotificationEvents.createdAt)).limit(20);
}

export async function markRoomNotificationEventSeen(userId: number, eventId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(roomNotificationEvents).set({ seenAt: new Date() })
    .where(and(eq(roomNotificationEvents.id, eventId), eq(roomNotificationEvents.recipientId, userId)));
}

function createShareToken() {
  return `${crypto.randomUUID().replaceAll("-", "")}${crypto.randomUUID().replaceAll("-", "")}`.slice(0, 64);
}

export async function listAchievementShares(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(achievementShares).where(eq(achievementShares.userId, userId));
}

export async function isAchievementUnlocked(userId: number, achievementId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [focus, tasks, memberships, shareRows] = await Promise.all([
    db.select({ durationMinutes: focusSessions.durationMinutes }).from(focusSessions).where(eq(focusSessions.userId, userId)),
    db.select({ id: dailyTasks.id }).from(dailyTasks).where(and(eq(dailyTasks.userId, userId), eq(dailyTasks.isDone, true))),
    db.select({ roomId: studyRoomMembers.roomId }).from(studyRoomMembers).where(eq(studyRoomMembers.userId, userId)),
    db.select({ shareToken: achievementShares.shareToken }).from(achievementShares).where(eq(achievementShares.userId, userId)),
  ]);
  if (achievementId === "good-guide") {
    const tokens = shareRows.map((r) => r.shareToken).filter((t): t is string => Boolean(t));
    if (!tokens.length) return false;
    const referred = await db.select({ id: users.id }).from(users).where(inArray(users.referredByShareToken, tokens)).limit(1);
    return referred.length > 0;
  }
  const roomIds = memberships.map(({ roomId }) => roomId);
  const roomSessions = roomIds.length ? await db.select({ elapsedSeconds: studyRoomSessions.elapsedSeconds }).from(studyRoomSessions).where(and(inArray(studyRoomSessions.roomId, roomIds), eq(studyRoomSessions.status, "completed"))) : [];
  const focusMinutes = focus.reduce((sum, session) => sum + session.durationMinutes, 0) + roomSessions.reduce((sum, session) => sum + Math.round(session.elapsedSeconds / 60), 0);
  return achievementId === "first-session" ? focus.length > 0
    : achievementId === "five-sessions" ? focus.length >= 5
    : achievementId === "three-hundred-minutes" ? focusMinutes >= 300
    : achievementId === "ten-tasks" ? tasks.length >= 10
    : false;
}

export async function upsertAchievementShare(input: { userId: number; achievementId: string; visibility: "private" | "link" | "public" }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const existing = (await db.select().from(achievementShares)
    .where(and(eq(achievementShares.userId, input.userId), eq(achievementShares.achievementId, input.achievementId))).limit(1))[0];
  const shareToken = input.visibility === "private" ? null : existing?.shareToken ?? createShareToken();
  if (existing) {
    await db.update(achievementShares).set({ visibility: input.visibility, shareToken })
      .where(and(eq(achievementShares.id, existing.id), eq(achievementShares.userId, input.userId)));
  } else {
    await db.insert(achievementShares).values({ ...input, shareToken });
  }
  return (await db.select().from(achievementShares)
    .where(and(eq(achievementShares.userId, input.userId), eq(achievementShares.achievementId, input.achievementId))).limit(1))[0];
}

export async function getPublicAchievementShare(shareToken: string) {
  const db = await getDb();
  if (!db) return null;
  const row = (await db.select({ share: achievementShares, user: users })
    .from(achievementShares).innerJoin(users, eq(achievementShares.userId, users.id))
    .where(and(eq(achievementShares.shareToken, shareToken), or(eq(achievementShares.visibility, "link"), eq(achievementShares.visibility, "public"))))
    .limit(1))[0];
  if (!row) return null;
  const definition = getAchievementDefinition(row.share.achievementId);
  if (!definition) return null;
  return toPublicAchievementShare({
    achievementId: row.share.achievementId,
    title: definition.title,
    description: definition.description,
    userName: row.user.name,
    visibility: row.share.visibility,
    userId: row.user.id,
    worshipDays: 0,
  });
}
