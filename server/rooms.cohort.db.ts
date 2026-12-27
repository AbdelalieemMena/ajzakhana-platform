// FR-ROM-11..17 — the cohort layer on a study room: silent sessions, the weekly
// challenge, scheduling, safe absence and the cohort rhythm score.
//
// Two rules hold across all of it:
//
// 1. Every read and write goes through assertRoomMembership, the same check the
//    rest of the room surface uses. A member of one room must never be able to
//    read another room's absences or reflections by passing its id.
// 2. Nothing is scheduled. "Resets at midnight" and "resets each Monday" are
//    comparisons against an Africa/Cairo date computed at read time — there is
//    no cron on this project and NFR-CST-01 will not buy one.
import { and, asc, desc, eq, gte, inArray, lt, lte } from "drizzle-orm";

import { getDb } from "./db.js";
import {
  dailyWorship,
  focusSessions,
  roomAbsences,
  roomChallengeStatuses,
  roomScheduledSessions,
  roomSessionReflections,
  roomSessionSummaries,
  roomWeeklyChallenges,
  studyRoomGoals,
  studyRoomMembers,
  studyRoomSessions,
  studyRooms,
  users,
} from "../drizzle/schema.js";
import {
  buildLast7DaysStrip,
  buildSessionSummary,
  cairoDateKey,
  computeCohortStreak,
  currentWeekStart,
  isFutureSchedule,
  normalizeReflection,
  roomDayQualifies,
  shiftDateKey,
  shouldUnlockBoard,
  summarizeCohortRhythm,
  type ChallengeStatus,
  type CohortRhythmScore,
} from "../shared/roomCohort.js";

const MESSAGES = {
  leaderOnly: "هذا الإجراء لقائد الغرفة ومالكها.",
  noSession: "لا توجد جلسة بهذا الرقم في هذه الغرفة.",
  sessionClosed: "انتهت هذه الجلسة بالفعل.",
  boardLocked: "الغرفة في مود صامت. البورد مغلق حتى تنتهي الجلسة ويجيب الجميع.",
  noChallenge: "لا يوجد تحدٍ لهذا الأسبوع بعد.",
  pastSchedule: "اختر وقتًا في المستقبل.",
} as const;

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db;
}

// Deliberately defined here rather than imported from product.db: several test
// suites replace that module wholesale with vi.mock, and a cohort read that
// depended on it failed on a missing mock export rather than on its own logic.
// The rule is identical — membership in this room, or nothing.
async function assertRoomMembership(userId: number, roomId: number) {
  const db = await requireDb();
  const membership = (await db.select().from(studyRoomMembers)
    .where(and(eq(studyRoomMembers.roomId, roomId), eq(studyRoomMembers.userId, userId))).limit(1))[0];
  if (!membership) throw new Error("Study room membership required");
  return membership;
}

// Leader or owner. Kept separate from membership because FR-ROM-11, 12 and 15
// are all "the leader decides for the room" while 16 is "each member decides
// for themselves" — conflating the two would let any member lock the board.
async function assertRoomLeader(userId: number, roomId: number) {
  const membership = await assertRoomMembership(userId, roomId);
  if (membership.role !== "owner" && membership.role !== "leader") throw new Error(MESSAGES.leaderOnly);
  return membership;
}

async function listMemberIds(roomId: number): Promise<number[]> {
  const db = await requireDb();
  const rows = await db.select({ userId: studyRoomMembers.userId }).from(studyRoomMembers).where(eq(studyRoomMembers.roomId, roomId));
  return rows.map((row) => row.userId);
}

// ---------------------------------------------------------------------------
// FR-ROM-11 — silent session
// ---------------------------------------------------------------------------

async function loadRoomSession(roomId: number, sessionId: number) {
  const db = await requireDb();
  const session = (await db.select().from(studyRoomSessions)
    .where(and(eq(studyRoomSessions.id, sessionId), eq(studyRoomSessions.roomId, roomId))).limit(1))[0];
  if (!session) throw new Error(MESSAGES.noSession);
  return session;
}

/** The session the board's lock, if any, belongs to. */
async function activeSilentSession(roomId: number) {
  const db = await requireDb();
  return (await db.select().from(studyRoomSessions)
    .where(and(eq(studyRoomSessions.roomId, roomId), eq(studyRoomSessions.silentModeActive, true)))
    .orderBy(desc(studyRoomSessions.createdAt)).limit(1))[0] ?? null;
}

export async function startSilentMode(input: { userId: number; roomId: number; sessionId: number }) {
  await assertRoomLeader(input.userId, input.roomId);
  const db = await requireDb();
  const session = await loadRoomSession(input.roomId, input.sessionId);
  if (session.status === "completed") throw new Error(MESSAGES.sessionClosed);
  await db.update(studyRoomSessions).set({ silentModeActive: true }).where(eq(studyRoomSessions.id, input.sessionId));
  return { roomId: input.roomId, sessionId: input.sessionId, silentModeActive: true };
}

export async function endSilentMode(input: { userId: number; roomId: number; sessionId: number }) {
  await assertRoomLeader(input.userId, input.roomId);
  const db = await requireDb();
  await loadRoomSession(input.roomId, input.sessionId);
  await db.update(studyRoomSessions).set({ silentModeActive: false }).where(eq(studyRoomSessions.id, input.sessionId));
  return { roomId: input.roomId, sessionId: input.sessionId, silentModeActive: false };
}

/**
 * The board's authoritative lock. Called before every board mutation, so a
 * client that never rendered the banner — or one calling the API directly —
 * is refused the same way the UI is.
 *
 * Read stays open: FR-ROM-11 freezes editing, it does not hide the board, and
 * a member who cannot see what the room is working on has no reason to reflect
 * on it afterwards.
 */
export async function assertBoardEditable(userId: number, roomId: number) {
  // Fails OPEN, unlike requireRoomAccess which fails closed.
  //
  // The two refusals are not the same kind of thing. Entitlement decides
  // whether someone paid, so an unverifiable answer there must refuse. This
  // decides whether a room asked for quiet, and the write it guards is already
  // gated by membership inside the board functions themselves. If the lock
  // cannot be read, refusing would freeze every room's board over a blip and
  // lose whatever the student had typed — a much worse outcome than one edit
  // landing during a silent minute.
  const db = await getDb();
  if (!db) return;

  const session = await activeSilentSession(roomId);
  if (!session) return;
  await assertRoomMembership(userId, roomId);
  // A lock that outlives its session is a bug that strands a room; re-checking
  // the unlock condition here means the board reopens even if the client that
  // should have released it went away.
  const state = await evaluateSilentUnlock(roomId, session);
  if (state.unlocked) return;
  throw new Error(MESSAGES.boardLocked);
}

async function evaluateSilentUnlock(roomId: number, session: typeof studyRoomSessions.$inferSelect) {
  const db = await requireDb();
  const [memberIds, reflections] = await Promise.all([
    listMemberIds(roomId),
    db.select().from(roomSessionReflections).where(eq(roomSessionReflections.sessionId, session.id)),
  ]);
  // The grace period runs from the moment the timer stopped, not from the
  // moment silent mode was switched on.
  const timerEndedAt = session.status === "completed" ? session.completedAt ?? session.updatedAt : null;
  const unlocked = shouldUnlockBoard({
    memberCount: memberIds.length,
    reflectionCount: reflections.length,
    timerEndedAt,
  });
  if (unlocked && session.silentModeActive) {
    await db.update(studyRoomSessions).set({ silentModeActive: false }).where(eq(studyRoomSessions.id, session.id));
  }
  return { unlocked, memberIds, reflections, timerEndedAt };
}

/**
 * What the room needs to draw the banner and decide whether to open the
 * "أنهيت إيه؟" modal for this viewer.
 */
export async function getSilentModeState(userId: number, roomId: number) {
  await assertRoomMembership(userId, roomId);
  const session = await activeSilentSession(roomId);
  if (!session) {
    return { active: false, sessionId: null, awaitingReflection: false, memberCount: 0, reflectionCount: 0, timerEnded: false, goal: null as string | null };
  }
  const state = await evaluateSilentUnlock(roomId, session);
  const timerEnded = session.status === "completed";
  return {
    active: !state.unlocked,
    sessionId: session.id,
    // The modal is FR-ROM-11's gate back to the board, so it only opens once
    // the timer has actually ended and only for someone who has not answered.
    awaitingReflection: !state.unlocked && timerEnded && !state.reflections.some((entry) => entry.userId === userId),
    memberCount: state.memberIds.length,
    reflectionCount: state.reflections.length,
    timerEnded,
    goal: session.goal,
  };
}

export async function submitReflection(input: { userId: number; roomId: number; sessionId: number; text: string }) {
  await assertRoomMembership(input.userId, input.roomId);
  const db = await requireDb();
  const session = await loadRoomSession(input.roomId, input.sessionId);
  const text = normalizeReflection(input.text);
  if (!text) throw new Error("اكتب سطرًا واحدًا عمّا أنهيته.");

  await db.insert(roomSessionReflections).values({
    roomId: input.roomId,
    sessionId: input.sessionId,
    userId: input.userId,
    sessionDate: cairoDateKey(session.completedAt ?? new Date()),
    reflectionText: text,
  }).onConflictDoUpdate({
    target: [roomSessionReflections.sessionId, roomSessionReflections.userId],
    // Answering twice corrects the answer rather than being refused: the
    // reflection is a note to the room, not a submission to be graded.
    set: { reflectionText: text },
  });

  // FR-ROM-11 says the responses are appended to the session summary, so the
  // summary is rebuilt here rather than only at completion.
  await ensureSessionSummary({ userId: input.userId, roomId: input.roomId, sessionId: input.sessionId });
  const state = await evaluateSilentUnlock(input.roomId, await loadRoomSession(input.roomId, input.sessionId));
  return { unlocked: state.unlocked, reflectionCount: state.reflections.length };
}

export async function listSessionReflections(userId: number, roomId: number, sessionId: number) {
  await assertRoomMembership(userId, roomId);
  const db = await requireDb();
  const rows = await db.select({
    userId: roomSessionReflections.userId,
    text: roomSessionReflections.reflectionText,
    name: users.name,
    createdAt: roomSessionReflections.createdAt,
  })
    .from(roomSessionReflections)
    .innerJoin(users, eq(roomSessionReflections.userId, users.id))
    .where(and(eq(roomSessionReflections.roomId, roomId), eq(roomSessionReflections.sessionId, sessionId)))
    .orderBy(asc(roomSessionReflections.createdAt));
  return rows;
}

// ---------------------------------------------------------------------------
// FR-ROM-14 (stub) — session summary
// ---------------------------------------------------------------------------

/**
 * FR-ROM-14 proper archives a read-only board page. That is not built, but
 * FR-ROM-11 promises the reflections land in a summary, so the record exists
 * and is kept current; boardPageId stays null until FR-ROM-14 fills it in.
 */
export async function ensureSessionSummary(input: { userId: number; roomId: number; sessionId: number }) {
  await assertRoomMembership(input.userId, input.roomId);
  const db = await requireDb();
  const session = await loadRoomSession(input.roomId, input.sessionId);
  const sessionDate = cairoDateKey(session.completedAt ?? session.createdAt);

  const [attendees, completedGoals, reflections] = await Promise.all([
    db.select({ name: users.name })
      .from(studyRoomMembers)
      .innerJoin(users, eq(studyRoomMembers.userId, users.id))
      .where(eq(studyRoomMembers.roomId, input.roomId)),
    db.select({ title: studyRoomGoals.title })
      .from(studyRoomGoals)
      // Only goals ticked off while this session was open. The room keeps its
      // goals for its whole life, so without the window every summary listed
      // everything the room had ever finished.
      .where(and(
        eq(studyRoomGoals.roomId, input.roomId),
        eq(studyRoomGoals.isDone, true),
        gte(studyRoomGoals.completedAt, session.createdAt),
        lte(studyRoomGoals.completedAt, session.completedAt ?? new Date()),
      )),
    db.select({ userId: roomSessionReflections.userId, text: roomSessionReflections.reflectionText, name: users.name })
      .from(roomSessionReflections)
      .innerJoin(users, eq(roomSessionReflections.userId, users.id))
      .where(eq(roomSessionReflections.sessionId, input.sessionId))
      .orderBy(asc(roomSessionReflections.createdAt)),
  ]);

  const summary = buildSessionSummary({
    sessionDate,
    durationSeconds: session.elapsedSeconds,
    goal: session.goal,
    attendees: attendees.map((row) => row.name ?? "عضو"),
    completedGoals: completedGoals.map((row) => row.title),
    reflections: reflections.map((row) => ({ userId: row.userId, name: row.name, text: row.text })),
  });

  await db.insert(roomSessionSummaries).values({
    roomId: input.roomId,
    sessionId: input.sessionId,
    sessionDate,
    summaryJson: JSON.stringify(summary),
  }).onConflictDoUpdate({
    target: roomSessionSummaries.sessionId,
    set: { summaryJson: JSON.stringify(summary), sessionDate },
  });
  return summary;
}

// ---------------------------------------------------------------------------
// FR-ROM-12 — weekly challenge
// ---------------------------------------------------------------------------

export async function setWeeklyChallenge(input: { userId: number; roomId: number; challengeText: string }) {
  await assertRoomLeader(input.userId, input.roomId);
  const db = await requireDb();
  const weekStart = currentWeekStart();
  const challengeText = input.challengeText.replace(/\s+/g, " ").trim();
  const inserted = await db.insert(roomWeeklyChallenges).values({
    roomId: input.roomId,
    challengeText,
    weekStart,
    createdBy: input.userId,
  }).onConflictDoUpdate({
    target: [roomWeeklyChallenges.roomId, roomWeeklyChallenges.weekStart],
    // Editing this week's challenge keeps the row, so the statuses members have
    // already recorded against it survive a wording change.
    set: { challengeText, createdBy: input.userId },
  }).returning({ id: roomWeeklyChallenges.id });
  return { id: inserted[0]?.id ?? null, weekStart, challengeText };
}

export async function recordChallengeStatus(input: { userId: number; roomId: number; status: ChallengeStatus }) {
  await assertRoomMembership(input.userId, input.roomId);
  const db = await requireDb();
  const weekStart = currentWeekStart();
  const challenge = (await db.select().from(roomWeeklyChallenges)
    .where(and(eq(roomWeeklyChallenges.roomId, input.roomId), eq(roomWeeklyChallenges.weekStart, weekStart))).limit(1))[0];
  if (!challenge) throw new Error(MESSAGES.noChallenge);
  const recordedDate = cairoDateKey();
  await db.insert(roomChallengeStatuses).values({
    challengeId: challenge.id,
    userId: input.userId,
    status: input.status,
    recordedDate,
  }).onConflictDoUpdate({
    target: [roomChallengeStatuses.challengeId, roomChallengeStatuses.userId, roomChallengeStatuses.recordedDate],
    // One status per member per day, changeable: a day that starts as 🔄 and
    // ends as ✅ should end as ✅.
    set: { status: input.status },
  });
  return { challengeId: challenge.id, status: input.status, recordedDate };
}

export async function getWeeklyChallenge(userId: number, roomId: number) {
  await assertRoomMembership(userId, roomId);
  const db = await requireDb();
  const weekStart = currentWeekStart();
  const today = cairoDateKey();
  const challenge = (await db.select().from(roomWeeklyChallenges)
    .where(and(eq(roomWeeklyChallenges.roomId, roomId), eq(roomWeeklyChallenges.weekStart, weekStart))).limit(1))[0];
  if (!challenge) return { challenge: null, weekStart, today, statuses: [] as Array<{ userId: number; name: string | null; status: ChallengeStatus }>, myStatus: null };

  const statuses = await db.select({
    userId: roomChallengeStatuses.userId,
    status: roomChallengeStatuses.status,
    name: users.name,
  })
    .from(roomChallengeStatuses)
    .innerJoin(users, eq(roomChallengeStatuses.userId, users.id))
    .where(and(eq(roomChallengeStatuses.challengeId, challenge.id), eq(roomChallengeStatuses.recordedDate, today)));

  return {
    challenge: { id: challenge.id, challengeText: challenge.challengeText, weekStart: challenge.weekStart },
    weekStart,
    today,
    statuses,
    myStatus: statuses.find((row) => row.userId === userId)?.status ?? null,
  };
}

// ---------------------------------------------------------------------------
// FR-ROM-15 — session scheduling
// ---------------------------------------------------------------------------

export async function scheduleSession(input: { userId: number; roomId: number; scheduledAt: Date }) {
  await assertRoomLeader(input.userId, input.roomId);
  if (!isFutureSchedule(input.scheduledAt)) throw new Error(MESSAGES.pastSchedule);
  const db = await requireDb();
  await db.insert(roomScheduledSessions).values({
    roomId: input.roomId,
    scheduledAt: input.scheduledAt,
    createdBy: input.userId,
  }).onConflictDoUpdate({
    // Unique on roomId: a room with two "next" sessions has no next session.
    target: roomScheduledSessions.roomId,
    set: { scheduledAt: input.scheduledAt, createdBy: input.userId },
  });
  return { roomId: input.roomId, scheduledAt: input.scheduledAt };
}

export async function cancelScheduledSession(input: { userId: number; roomId: number }) {
  await assertRoomLeader(input.userId, input.roomId);
  const db = await requireDb();
  await db.delete(roomScheduledSessions).where(eq(roomScheduledSessions.roomId, input.roomId));
  return { roomId: input.roomId, scheduledAt: null };
}

export async function getScheduledSession(userId: number, roomId: number) {
  await assertRoomMembership(userId, roomId);
  const db = await requireDb();
  const row = (await db.select().from(roomScheduledSessions).where(eq(roomScheduledSessions.roomId, roomId)).limit(1))[0];
  // A past session is not "next": the row is left in place so the leader sees
  // what they last set, but the banner stops.
  if (!row || !isFutureSchedule(row.scheduledAt)) return null;
  return { roomId, scheduledAt: row.scheduledAt };
}

/**
 * FR-ROM-15's /today surface: every room this student belongs to that has a
 * session still ahead of it. One query for the whole page rather than one per
 * room card.
 */
export async function listUpcomingRoomSessions(userId: number) {
  const db = await requireDb();
  const rows = await db.select({
    roomId: studyRooms.id,
    title: studyRooms.title,
    scheduledAt: roomScheduledSessions.scheduledAt,
  })
    .from(studyRoomMembers)
    .innerJoin(studyRooms, eq(studyRoomMembers.roomId, studyRooms.id))
    .innerJoin(roomScheduledSessions, eq(roomScheduledSessions.roomId, studyRooms.id))
    .where(and(eq(studyRoomMembers.userId, userId), eq(studyRooms.isActive, true)))
    .orderBy(asc(roomScheduledSessions.scheduledAt));
  return rows.filter((row) => isFutureSchedule(row.scheduledAt));
}

// ---------------------------------------------------------------------------
// FR-ROM-16 — safe absence
// ---------------------------------------------------------------------------

export async function markAbsent(input: { userId: number; roomId: number }) {
  await assertRoomMembership(input.userId, input.roomId);
  const db = await requireDb();
  const absenceDate = cairoDateKey();
  await db.insert(roomAbsences).values({ roomId: input.roomId, userId: input.userId, absenceDate })
    // Pressing it twice is not an error; it is the same statement about today.
    .onConflictDoNothing({ target: [roomAbsences.roomId, roomAbsences.userId, roomAbsences.absenceDate] });
  return { roomId: input.roomId, absent: true, absenceDate };
}

export async function cancelAbsence(input: { userId: number; roomId: number }) {
  await assertRoomMembership(input.userId, input.roomId);
  const db = await requireDb();
  const absenceDate = cairoDateKey();
  await db.delete(roomAbsences).where(and(
    eq(roomAbsences.roomId, input.roomId),
    eq(roomAbsences.userId, input.userId),
    eq(roomAbsences.absenceDate, absenceDate)
  ));
  return { roomId: input.roomId, absent: false, absenceDate };
}

/** The member list with today's absence flag. No scores: FR-ROM-17 forbids them. */
export async function getMemberStatuses(userId: number, roomId: number) {
  await assertRoomMembership(userId, roomId);
  const db = await requireDb();
  const today = cairoDateKey();
  const [members, absences] = await Promise.all([
    db.select({ userId: studyRoomMembers.userId, role: studyRoomMembers.role, name: users.name })
      .from(studyRoomMembers)
      .innerJoin(users, eq(studyRoomMembers.userId, users.id))
      .where(eq(studyRoomMembers.roomId, roomId))
      .orderBy(asc(studyRoomMembers.joinedAt)),
    db.select({ userId: roomAbsences.userId }).from(roomAbsences)
      .where(and(eq(roomAbsences.roomId, roomId), eq(roomAbsences.absenceDate, today))),
  ]);
  const absent = new Set(absences.map((row) => row.userId));
  return {
    today,
    members: members.map((member) => ({ ...member, isAbsentToday: absent.has(member.userId), isMe: member.userId === userId })),
    iAmAbsent: absent.has(userId),
  };
}

// ---------------------------------------------------------------------------
// FR-ROM-17 — cohort rhythm score
// ---------------------------------------------------------------------------

/**
 * "X of Y members completed their rhythm today", where a complete rhythm is a
 * focus session and a worship entry on the same Cairo day — the same definition
 * metrics.ts uses for the north star, not a second one.
 *
 * Focus sessions carry an instant, not a date key, and Egypt has observed DST
 * since 2023, so a fixed +02:00 offset would misfile sessions near midnight for
 * half the year. A generous UTC window is fetched and the Cairo day is decided
 * in JS instead.
 */
export async function getCohortRhythmScore(
  userId: number,
  roomId: number
): Promise<CohortRhythmScore & { today: string; streak: number; last7Days: Array<{ dateKey: string; active: boolean }> }> {
  await assertRoomMembership(userId, roomId);
  const db = await requireDb();
  const now = new Date();
  const today = cairoDateKey(now);
  const memberIds = await listMemberIds(roomId);
  if (!memberIds.length) {
    return {
      complete: 0,
      total: 0,
      absent: 0,
      today,
      streak: 0,
      last7Days: buildLast7DaysStrip([], today),
    };
  }

  // Fetch 14 days so the collective room streak and 7-day strip share one query.
  const streakSinceKey = shiftDateKey(today, -14);
  const windowFrom = new Date(`${streakSinceKey}T00:00:00Z`);
  windowFrom.setUTCDate(windowFrom.getUTCDate() - 1);
  const windowTo = new Date(`${today}T00:00:00Z`);
  windowTo.setUTCDate(windowTo.getUTCDate() + 2);

  const [focus, worship, absences] = await Promise.all([
    db.select({ userId: focusSessions.userId, completedAt: focusSessions.completedAt })
      .from(focusSessions)
      .where(and(
        inArray(focusSessions.userId, memberIds),
        gte(focusSessions.completedAt, windowFrom),
        lt(focusSessions.completedAt, windowTo)
      )),
    db.select({ userId: dailyWorship.userId, dateKey: dailyWorship.dateKey })
      .from(dailyWorship)
      .where(and(
        inArray(dailyWorship.userId, memberIds),
        gte(dailyWorship.dateKey, streakSinceKey),
        lte(dailyWorship.dateKey, today)
      )),
    db.select({ userId: roomAbsences.userId, absenceDate: roomAbsences.absenceDate })
      .from(roomAbsences)
      .where(and(
        eq(roomAbsences.roomId, roomId),
        gte(roomAbsences.absenceDate, streakSinceKey),
        lte(roomAbsences.absenceDate, today)
      )),
  ]);

  const focusByDay = new Map<string, number[]>();
  for (const row of focus) {
    const key = cairoDateKey(row.completedAt);
    const list = focusByDay.get(key) ?? [];
    list.push(row.userId);
    focusByDay.set(key, list);
  }
  const worshipByDay = new Map<string, number[]>();
  for (const row of worship) {
    const list = worshipByDay.get(row.dateKey) ?? [];
    list.push(row.userId);
    worshipByDay.set(row.dateKey, list);
  }
  const absencesByDay = new Map<string, number[]>();
  for (const row of absences) {
    const list = absencesByDay.get(row.absenceDate) ?? [];
    list.push(row.userId);
    absencesByDay.set(row.absenceDate, list);
  }

  const qualifyingDays: string[] = [];
  for (let offset = -14; offset <= 0; offset += 1) {
    const key = shiftDateKey(today, offset);
    const dayScore = summarizeCohortRhythm({
      memberIds,
      absentMemberIds: absencesByDay.get(key) ?? [],
      focusMemberIds: focusByDay.get(key) ?? [],
      worshipMemberIds: worshipByDay.get(key) ?? [],
    });
    if (roomDayQualifies(dayScore)) qualifyingDays.push(key);
  }

  const score = summarizeCohortRhythm({
    memberIds,
    absentMemberIds: absencesByDay.get(today) ?? [],
    focusMemberIds: focusByDay.get(today) ?? [],
    worshipMemberIds: worshipByDay.get(today) ?? [],
  });
  return {
    ...score,
    today,
    streak: computeCohortStreak(qualifyingDays, today),
    last7Days: buildLast7DaysStrip(qualifyingDays, today),
  };
}

/** The same score for every room on the list page, without N round trips. */
export async function listCohortRhythmScores(userId: number) {
  const db = await requireDb();
  const mine = await db.select({ roomId: studyRoomMembers.roomId })
    .from(studyRoomMembers).where(eq(studyRoomMembers.userId, userId));
  const roomIds = Array.from(new Set(mine.map((row) => row.roomId)));
  if (!roomIds.length) return [] as Array<CohortRhythmScore & { roomId: number; today: string }>;

  // Everyone in those rooms, not just this student: the score is the cohort's.
  const memberships = await db.select({ roomId: studyRoomMembers.roomId, userId: studyRoomMembers.userId })
    .from(studyRoomMembers).where(inArray(studyRoomMembers.roomId, roomIds));

  const now = new Date();
  const today = cairoDateKey(now);
  const allMemberIds = Array.from(new Set(memberships.map((row) => row.userId)));

  const windowFrom = new Date(`${today}T00:00:00Z`);
  windowFrom.setUTCDate(windowFrom.getUTCDate() - 1);
  const windowTo = new Date(`${today}T00:00:00Z`);
  windowTo.setUTCDate(windowTo.getUTCDate() + 2);

  const [focus, worship, absences] = await Promise.all([
    db.select({ userId: focusSessions.userId, completedAt: focusSessions.completedAt })
      .from(focusSessions)
      .where(and(
        inArray(focusSessions.userId, allMemberIds),
        gte(focusSessions.completedAt, windowFrom),
        lt(focusSessions.completedAt, windowTo)
      )),
    db.select({ userId: dailyWorship.userId })
      .from(dailyWorship)
      .where(and(inArray(dailyWorship.userId, allMemberIds), eq(dailyWorship.dateKey, today))),
    db.select({ roomId: roomAbsences.roomId, userId: roomAbsences.userId })
      .from(roomAbsences)
      .where(and(inArray(roomAbsences.roomId, roomIds), eq(roomAbsences.absenceDate, today))),
  ]);

  const focusToday = focus.filter((row) => cairoDateKey(row.completedAt) === today).map((row) => row.userId);
  const worshipToday = worship.map((row) => row.userId);

  return roomIds.map((roomId) => ({
    roomId,
    today,
    ...summarizeCohortRhythm({
      memberIds: memberships.filter((row) => row.roomId === roomId).map((row) => row.userId),
      absentMemberIds: absences.filter((row) => row.roomId === roomId).map((row) => row.userId),
      focusMemberIds: focusToday,
      worshipMemberIds: worshipToday,
    }),
  }));
}

export { MESSAGES as ROOM_COHORT_MESSAGES };
