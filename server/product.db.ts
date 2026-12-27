import { and, asc, count, desc, eq, gte, inArray, isNull, lt, lte, notInArray, or, sql } from "drizzle-orm";
import {
  achievementShares,
  academicExams,
  academicProfiles,
  academicTerms,
  canvasCards,
  dailyTasks,
  dailyWorship,
  focusSessions,
  subjectItems,
  subjects,
  studyRoomMembers,
  studyRooms,
  studyRoomSessions,
  roomNotificationEvents,
  quranWirdPreferences,
  notificationPreferences,
  userSettings,
  restSelections,
  favoriteSources,
  studyRoomGoals,
  studyRoomBoardPages,
  studyRoomBoardPresence,
  users,
} from "../drizzle/schema.js";
import { parseRoomLabels, serializeRoomLabels } from "../shared/roomLabels.js";
import { describeNarrowing, narrowSuggestions, type DiscoveryScope } from "../shared/roomDiscovery.js";
import {
  appendMeetingNotesBlock,
  canManageRoomBoardTree,
  blocksForTemplate,
  defaultRoomBoardBlocks,
  parseBoardTemplateId,
  parsePageKind,
  ROOM_BOARD_PAGE_LIMIT,
  ROOM_BOARD_TEMPLATES,
  ROOM_BOARD_PRESENCE_MS,
  sanitizeRoomBoardBlocks,
  type RoomBoardBlock,
} from "../shared/roomBoard.js";
import { getDb, getNotificationPreference } from "./db.js";
import { ACHIEVEMENT_DEFINITIONS } from "../shared/achievements.js";
import { attachLectureFocus } from "../shared/lectureProgress.js";
import { cairoDateKey } from "../shared/roomCohort.js";

const emptyWorship = (userId: number, dateKey: string) => ({
  id: 0,
  userId,
  dateKey,
  fajrDone: false,
  dhuhrDone: false,
  asrDone: false,
  maghribDone: false,
  ishaDone: false,
  wirdPages: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
});

export async function getTodayData(userId: number, dateKey: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [tasks, worshipRows, sessions] = await Promise.all([
    db.select().from(dailyTasks).where(and(eq(dailyTasks.userId, userId), eq(dailyTasks.dateKey, dateKey))).orderBy(asc(dailyTasks.createdAt)),
    db.select().from(dailyWorship).where(and(eq(dailyWorship.userId, userId), eq(dailyWorship.dateKey, dateKey))).limit(1),
    db.select().from(focusSessions).where(eq(focusSessions.userId, userId)).orderBy(desc(focusSessions.completedAt)).limit(5),
  ]);
  return { tasks, worship: worshipRows[0] ?? emptyWorship(userId, dateKey), sessions };
}

export async function addDailyTask(input: { userId: number; dateKey: string; title: string; prayerAnchor: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const inserted = await db.insert(dailyTasks).values(input).returning({ id: dailyTasks.id });
  return { id: inserted[0]?.id ?? null };
}

export async function toggleDailyTask(userId: number, taskId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const task = (await db.select().from(dailyTasks).where(and(eq(dailyTasks.id, taskId), eq(dailyTasks.userId, userId))).limit(1))[0];
  if (!task) throw new Error("Task not found");
  await db.update(dailyTasks).set({ isDone: !task.isDone }).where(and(eq(dailyTasks.id, taskId), eq(dailyTasks.userId, userId)));
}

export async function getUnifiedSettings(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [settings, notifications, quran] = await Promise.all([
    db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1),
    getNotificationPreference(userId),
    getQuranWirdPreference(userId),
  ]);
  return {
    theme: settings[0]?.theme ?? "light",
    hasStoredTheme: Boolean(settings[0]),
    soundEnabled: settings[0]?.soundEnabled ?? true,
    soundVolume: settings[0]?.soundVolume ?? 70,
    primaryColor: settings[0]?.primaryColor ?? "#8e607c",
    favoriteSheikhName: settings[0]?.favoriteSheikhName ?? null,
    favoriteSheikhUrl: settings[0]?.favoriteSheikhUrl ?? null,
    favoritePodcastName: settings[0]?.favoritePodcastName ?? null,
    favoritePodcastUrl: settings[0]?.favoritePodcastUrl ?? null,
    timezone: notifications?.timezone ?? "Africa/Cairo",
    quran,
  } as const;
}

export async function saveUnifiedSettings(input: {
  userId: number;
  theme: "light" | "dark";
  soundEnabled: boolean;
  soundVolume: number;
  primaryColor: string;
  timezone: string;
  favoriteSheikhName?: string | null;
  favoriteSheikhUrl?: string | null;
  favoritePodcastName?: string | null;
  favoritePodcastUrl?: string | null;
  quran: { mode: "surah" | "juz" | "hizb"; targetNumber: number; reciter: "minshawi" | "husary" | "banna"; openMushaf: boolean };
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.transaction(async (tx) => {
    await tx.insert(userSettings).values({ userId: input.userId, theme: input.theme, soundEnabled: input.soundEnabled, soundVolume: input.soundVolume, primaryColor: input.primaryColor, favoriteSheikhName: input.favoriteSheikhName ?? null, favoriteSheikhUrl: input.favoriteSheikhUrl ?? null, favoritePodcastName: input.favoritePodcastName ?? null, favoritePodcastUrl: input.favoritePodcastUrl ?? null }).onConflictDoUpdate({ target: userSettings.userId,
      set: { theme: input.theme, soundEnabled: input.soundEnabled, soundVolume: input.soundVolume, primaryColor: input.primaryColor, favoriteSheikhName: input.favoriteSheikhName ?? null, favoriteSheikhUrl: input.favoriteSheikhUrl ?? null, favoritePodcastName: input.favoritePodcastName ?? null, favoritePodcastUrl: input.favoritePodcastUrl ?? null },
    });
    await tx.insert(notificationPreferences).values({ userId: input.userId, focusEnabled: false, prayerEnabled: false, prayerMinutesBefore: 10, timezone: input.timezone }).onConflictDoUpdate({ target: notificationPreferences.userId,
      set: { timezone: input.timezone },
    });
    await tx.insert(quranWirdPreferences).values({ userId: input.userId, ...input.quran }).onConflictDoUpdate({ target: quranWirdPreferences.userId,
      set: { mode: input.quran.mode, targetNumber: input.quran.targetNumber, reciter: input.quran.reciter, openMushaf: input.quran.openMushaf },
    });
  });
  return getUnifiedSettings(input.userId);
}

export async function getQuranWirdPreference(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const rows = await db.select().from(quranWirdPreferences).where(eq(quranWirdPreferences.userId, userId)).limit(1);
  return rows[0] ?? { mode: "surah" as const, targetNumber: 1, reciter: "minshawi" as const, openMushaf: true };
}

export async function saveQuranWirdPreference(input: {
  userId: number;
  mode: "surah" | "juz" | "hizb";
  targetNumber: number;
  reciter: "minshawi" | "husary" | "banna";
  openMushaf: boolean;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.insert(quranWirdPreferences).values(input).onConflictDoUpdate({ target: quranWirdPreferences.userId,
    set: {
      mode: input.mode,
      targetNumber: input.targetNumber,
      reciter: input.reciter,
      openMushaf: input.openMushaf,
    },
  });
  return getQuranWirdPreference(input.userId);
}

export async function saveWorship(input: {
  userId: number; dateKey: string; fajrDone: boolean; dhuhrDone: boolean; asrDone: boolean; maghribDone: boolean; ishaDone: boolean; wirdPages: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.insert(dailyWorship).values(input).onConflictDoUpdate({ target: [dailyWorship.userId, dailyWorship.dateKey],
    set: {
      fajrDone: input.fajrDone,
      dhuhrDone: input.dhuhrDone,
      asrDone: input.asrDone,
      maghribDone: input.maghribDone,
      ishaDone: input.ishaDone,
      wirdPages: input.wirdPages,
    },
  });
}

export async function listAcademicTerms(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.select().from(academicTerms).where(eq(academicTerms.userId, userId)).orderBy(desc(academicTerms.isCurrent), desc(academicTerms.startsAt));
}

export async function createAcademicTerm(input: { userId: number; title: string; startsAt: Date; endsAt: Date; isCurrent: boolean }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  if (input.endsAt <= input.startsAt) throw new Error("Term end must be after start");
  return db.transaction(async (tx) => {
    if (input.isCurrent) await tx.update(academicTerms).set({ isCurrent: false }).where(eq(academicTerms.userId, input.userId));
    const inserted = await tx.insert(academicTerms).values(input).returning({ id: academicTerms.id });
    const id = inserted[0]?.id;
    if (!id) throw new Error("Term creation failed");
    return (await tx.select().from(academicTerms).where(and(eq(academicTerms.id, id), eq(academicTerms.userId, input.userId))).limit(1))[0];
  });
}

export async function listAcademicExams(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.select({ exam: academicExams, subjectTitle: subjects.title }).from(academicExams)
    .innerJoin(subjects, and(eq(academicExams.subjectId, subjects.id), eq(academicExams.userId, subjects.userId)))
    .where(eq(academicExams.userId, userId)).orderBy(asc(academicExams.scheduledFor));
}

export async function createAcademicExam(input: { userId: number; subjectId: number; title: string; scheduledFor: Date; notes?: string | null }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.transaction(async (tx) => {
    const subject = (await tx.select().from(subjects).where(and(eq(subjects.id, input.subjectId), eq(subjects.userId, input.userId))).limit(1))[0];
    if (!subject) throw new Error("Subject not found");
    const inserted = await tx.insert(academicExams).values({ ...input, status: "planned" }).returning({ id: academicExams.id });
    const id = inserted[0]?.id;
    if (!id) throw new Error("Exam creation failed");
    return (await tx.select().from(academicExams).where(and(eq(academicExams.id, id), eq(academicExams.userId, input.userId))).limit(1))[0];
  });
}

export async function toggleAcademicExam(userId: number, examId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const exam = (await db.select().from(academicExams).where(and(eq(academicExams.id, examId), eq(academicExams.userId, userId))).limit(1))[0];
  if (!exam) throw new Error("Exam not found");
  await db.update(academicExams).set({ status: exam.status === "done" ? "planned" : "done" }).where(and(eq(academicExams.id, examId), eq(academicExams.userId, userId)));
}

// Postgres sorts NULL above everything in a descending order, so a source that
// was never opened would otherwise lead the list ahead of the one opened today.
const lastOpenedFirst = sql`${favoriteSources.lastOpenedAt} desc nulls last`;

export async function listFavoriteSources(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.select({ source: favoriteSources, subjectTitle: subjects.title }).from(favoriteSources)
    .leftJoin(subjects, and(eq(favoriteSources.subjectId, subjects.id), eq(favoriteSources.userId, subjects.userId)))
    .where(eq(favoriteSources.userId, userId)).orderBy(lastOpenedFirst, desc(favoriteSources.createdAt));
}

export async function createFavoriteSource(input: { userId: number; subjectId?: number | null; name: string; sourceType: string; url: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.transaction(async (tx) => {
    if (input.subjectId) {
      const subject = (await tx.select().from(subjects).where(and(eq(subjects.id, input.subjectId), eq(subjects.userId, input.userId))).limit(1))[0];
      if (!subject) throw new Error("Subject not found");
    }
    const inserted = await tx.insert(favoriteSources).values({ ...input, subjectId: input.subjectId ?? null }).returning({ id: favoriteSources.id });
    const id = inserted[0]?.id;
    if (!id) throw new Error("Favorite source creation failed");
    return (await tx.select().from(favoriteSources).where(and(eq(favoriteSources.id, id), eq(favoriteSources.userId, input.userId))).limit(1))[0];
  });
}

export async function deleteFavoriteSource(userId: number, sourceId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.delete(favoriteSources).where(and(eq(favoriteSources.id, sourceId), eq(favoriteSources.userId, userId)));
}

export async function openFavoriteSource(userId: number, sourceId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const now = new Date();
  await db.update(favoriteSources).set({ openCount: sql`${favoriteSources.openCount} + 1`, lastOpenedAt: now }).where(and(eq(favoriteSources.id, sourceId), eq(favoriteSources.userId, userId)));
  const source = (await db.select().from(favoriteSources).where(and(eq(favoriteSources.id, sourceId), eq(favoriteSources.userId, userId))).limit(1))[0];
  if (!source) throw new Error("Favorite source not found");
  return source;
}

export async function listSubjects(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const rows = await db.select({ subject: subjects, termTitle: academicTerms.title }).from(subjects)
    .leftJoin(academicTerms, and(eq(subjects.termId, academicTerms.id), eq(subjects.userId, academicTerms.userId)))
    .where(eq(subjects.userId, userId)).orderBy(asc(subjects.createdAt));
  if (!rows.length) return [];
  // One query per table for every subject at once, grouped here, instead of
  // three queries per subject. Each group keeps the order its query gave it.
  const subjectIds = rows.map(({ subject }) => subject.id);
  const [allItems, allExams, allSessions] = await Promise.all([
    db.select().from(subjectItems).where(and(eq(subjectItems.userId, userId), inArray(subjectItems.subjectId, subjectIds))).orderBy(asc(subjectItems.createdAt)),
    db.select().from(academicExams).where(and(eq(academicExams.userId, userId), inArray(academicExams.subjectId, subjectIds))).orderBy(asc(academicExams.scheduledFor)),
    db.select().from(focusSessions).where(and(eq(focusSessions.userId, userId), inArray(focusSessions.subjectId, subjectIds))).orderBy(desc(focusSessions.completedAt)),
  ]);
  const groupBySubject = <T extends { subjectId: number | null }>(list: T[]) => {
    const grouped = new Map<number, T[]>();
    for (const row of list) {
      if (row.subjectId == null) continue;
      const bucket = grouped.get(row.subjectId);
      if (bucket) bucket.push(row);
      else grouped.set(row.subjectId, [row]);
    }
    return grouped;
  };
  const itemsBySubject = groupBySubject(allItems);
  const examsBySubject = groupBySubject(allExams);
  const sessionsBySubject = groupBySubject(allSessions);
  return rows.map(({ subject, termTitle }) => {
    const items = itemsBySubject.get(subject.id) ?? [];
    const exams = examsBySubject.get(subject.id) ?? [];
    const sessions = sessionsBySubject.get(subject.id) ?? [];
    return {
      ...subject,
      termTitle: termTitle ?? null,
      items: attachLectureFocus(items, sessions),
      exams,
      sessions: sessions.slice(0, 8).map((session) => ({ ...session, studyItemTitle: items.find((item) => item.id === session.subjectItemId)?.title ?? null })),
      totalFocusMinutes: sessions.reduce((sum, session) => sum + session.durationMinutes, 0),
    };
  });
}

export async function getSubjectDetail(userId: number, subjectId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const subject = (await db.select({ subject: subjects, termTitle: academicTerms.title }).from(subjects)
    .leftJoin(academicTerms, and(eq(subjects.termId, academicTerms.id), eq(subjects.userId, academicTerms.userId)))
    .where(and(eq(subjects.id, subjectId), eq(subjects.userId, userId))).limit(1))[0];
  if (!subject) throw new Error("Subject not found");
  const [items, exams, sessions, sources, rooms] = await Promise.all([
    db.select().from(subjectItems).where(and(eq(subjectItems.userId, userId), eq(subjectItems.subjectId, subjectId))).orderBy(asc(subjectItems.createdAt)),
    db.select().from(academicExams).where(and(eq(academicExams.userId, userId), eq(academicExams.subjectId, subjectId))).orderBy(asc(academicExams.scheduledFor)),
    db.select().from(focusSessions).where(and(eq(focusSessions.userId, userId), eq(focusSessions.subjectId, subjectId))).orderBy(desc(focusSessions.completedAt)),
    db.select().from(favoriteSources).where(and(eq(favoriteSources.userId, userId), eq(favoriteSources.subjectId, subjectId))).orderBy(lastOpenedFirst),
    db.select().from(studyRooms).where(and(eq(studyRooms.ownerId, userId), eq(studyRooms.subjectId, subjectId))).orderBy(desc(studyRooms.createdAt)),
  ]);
  type SubjectTimelineEvent = { id: string; kind: string; title: string; date: Date; status: string; itemType?: string; notes?: string | null; activityType?: string; durationMinutes?: number; sourceType?: string; url?: string };
  const timeline: SubjectTimelineEvent[] = [
    ...items.map((item) => ({ id: `item-${item.id}`, kind: "item", title: item.title, date: item.scheduledFor ?? item.createdAt, status: item.status, itemType: item.itemType })),
    ...exams.map((exam) => ({ id: `exam-${exam.id}`, kind: "exam", title: exam.title, date: exam.scheduledFor, status: exam.status, notes: exam.notes })),
    ...sessions.map((session) => ({ id: `focus-${session.id}`, kind: "focus", title: session.goal, date: session.completedAt, status: "completed", activityType: session.activityType, durationMinutes: session.durationMinutes })),
    ...sources.map((source) => ({ id: `source-${source.id}`, kind: "source", title: source.name, date: source.lastOpenedAt ?? source.createdAt, status: "saved", sourceType: source.sourceType, url: source.url })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());
  return { ...subject.subject, termTitle: subject.termTitle ?? null, items: attachLectureFocus(items, sessions), exams, sessions, sources, rooms, timeline, totalFocusMinutes: sessions.reduce((sum, session) => sum + session.durationMinutes, 0) };
}

export async function createSubject(input: { userId: number; termId?: number | null; title: string; color: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.transaction(async (tx) => {
    if (input.termId) {
      const term = (await tx.select().from(academicTerms).where(and(eq(academicTerms.id, input.termId), eq(academicTerms.userId, input.userId))).limit(1))[0];
      if (!term) throw new Error("Term not found");
    }
    const result = await tx.insert(subjects).values({ ...input, termId: input.termId ?? null }).returning({ id: subjects.id });
    return { id: result[0].id };
  });
}

async function assertSubjectOwnership(userId: number, subjectId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const subject = (await db.select().from(subjects).where(and(eq(subjects.id, subjectId), eq(subjects.userId, userId))).limit(1))[0];
  if (!subject) throw new Error("Subject not found");
}

export async function createSubjectItem(input: { userId: number; subjectId: number; title: string; itemType: string; scheduledFor?: Date | null; targetMinutes?: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.transaction(async (tx) => {
    const subject = (await tx.select().from(subjects).where(and(eq(subjects.id, input.subjectId), eq(subjects.userId, input.userId))).limit(1))[0];
    if (!subject) throw new Error("Subject not found");
    const result = await tx.insert(subjectItems).values({
      userId: input.userId,
      subjectId: input.subjectId,
      title: input.title,
      itemType: input.itemType,
      scheduledFor: input.scheduledFor ?? null,
      targetMinutes: input.targetMinutes ?? 120,
    }).returning({ id: subjectItems.id });
    return { id: result[0].id };
  });
}

export async function updateSubjectItemTarget(userId: number, itemId: number, targetMinutes: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const item = (await db.select().from(subjectItems).where(and(eq(subjectItems.id, itemId), eq(subjectItems.userId, userId))).limit(1))[0];
  if (!item) throw new Error("Study item not found");
  await db.update(subjectItems).set({ targetMinutes }).where(and(eq(subjectItems.id, itemId), eq(subjectItems.userId, userId)));
}

export async function toggleSubjectItem(userId: number, itemId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const item = (await db.select().from(subjectItems).where(and(eq(subjectItems.id, itemId), eq(subjectItems.userId, userId))).limit(1))[0];
  if (!item) throw new Error("Study item not found");
  await db.update(subjectItems).set({ status: item.status === "done" ? "planned" : "done" }).where(and(eq(subjectItems.id, itemId), eq(subjectItems.userId, userId)));
}

export async function recordFocusSession(input: { userId: number; subjectId?: number | null; subjectItemId?: number | null; activityType: string; goal: string; durationMinutes: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.transaction(async (tx) => {
    let verifiedSubjectId = input.subjectId ?? null;
    if (verifiedSubjectId) {
      const subject = (await tx.select().from(subjects).where(and(eq(subjects.id, verifiedSubjectId), eq(subjects.userId, input.userId))).limit(1))[0];
      if (!subject) throw new Error("Subject not found");
    }
    if (input.subjectItemId) {
      const item = (await tx.select().from(subjectItems).where(and(eq(subjectItems.id, input.subjectItemId), eq(subjectItems.userId, input.userId))).limit(1))[0];
      if (!item || (verifiedSubjectId && item.subjectId !== verifiedSubjectId)) throw new Error("Study item not found");
      verifiedSubjectId = item.subjectId;
    }
    await tx.insert(focusSessions).values({ ...input, subjectId: verifiedSubjectId });
  });
}

export async function chooseRestActivity(userId: number, activityKey: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.insert(restSelections).values({ userId, activityKey });
}

export async function getRecentRestActivities(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.select().from(restSelections).where(eq(restSelections.userId, userId)).orderBy(desc(restSelections.createdAt)).limit(6);
}

export async function listCanvasCards(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.select().from(canvasCards).where(eq(canvasCards.userId, userId)).orderBy(asc(canvasCards.sortOrder), desc(canvasCards.createdAt));
}

export async function createCanvasCard(input: { userId: number; title: string; content?: string | null; cardType: string; color: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.transaction(async (tx) => {
    const cards = await tx.select().from(canvasCards).where(eq(canvasCards.userId, input.userId)).orderBy(asc(canvasCards.sortOrder), desc(canvasCards.createdAt));
    await tx.insert(canvasCards).values({ ...input, sortOrder: cards.length });
  });
}

export async function deleteCanvasCard(userId: number, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.delete(canvasCards).where(and(eq(canvasCards.id, id), eq(canvasCards.userId, userId)));
}

export async function moveCanvasCard(userId: number, id: number, direction: "up" | "down") {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.transaction(async (tx) => {
    const cards = await tx.select().from(canvasCards).where(eq(canvasCards.userId, userId)).orderBy(asc(canvasCards.sortOrder), desc(canvasCards.createdAt));
    const currentIndex = cards.findIndex((card) => card.id === id);
    const nextIndex = currentIndex + (direction === "up" ? -1 : 1);
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= cards.length) return;
    const current = cards[currentIndex];
    const neighbor = cards[nextIndex];
    await tx.update(canvasCards).set({ sortOrder: neighbor.sortOrder }).where(and(eq(canvasCards.id, current.id), eq(canvasCards.userId, userId)));
    await tx.update(canvasCards).set({ sortOrder: current.sortOrder }).where(and(eq(canvasCards.id, neighbor.id), eq(canvasCards.userId, userId)));
  });
}

function createInviteCode() {
  return `AJZ-${Math.random().toString(36).slice(2, 9).toUpperCase()}`;
}

export async function createStudyRoom(input: { userId: number; subjectId: number; roomType: "course" | "capstone"; title: string; goal: string; labels?: string[] }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.transaction(async (tx) => {
    const subject = (await tx.select().from(subjects).where(and(eq(subjects.id, input.subjectId), eq(subjects.userId, input.userId))).limit(1))[0];
    if (!subject) throw new Error("Subject not found");
    const inviteCode = createInviteCode();
    const { labels, ...roomInput } = input;
    const inserted = await tx.insert(studyRooms).values({ ...roomInput, ownerId: input.userId, inviteCode, labelsJson: serializeRoomLabels(labels ?? []) }).returning({ id: studyRooms.id });
    const roomId = inserted[0]?.id;
    if (!roomId) throw new Error("Room creation failed");
    await tx.insert(studyRoomMembers).values({ roomId, userId: input.userId, role: "owner" });
    await tx.insert(studyRoomGoals).values({ roomId, createdBy: input.userId, title: input.goal });
    await tx.insert(studyRoomBoardPages).values({
      roomId,
      title: "محضر الغرفة",
      kind: input.roomType === "capstone" ? "project" : "lecture",
      sortOrder: 0,
      blocksJson: JSON.stringify(defaultRoomBoardBlocks()),
      updatedBy: input.userId,
    });
    return { id: roomId, inviteCode };
  });
}

// The rooms a user belongs to, optionally narrowed to one, with the counts and
// goals each card shows. Shared by the list and by getStudyRoom so a single
// room is built exactly as it appears in the list, without building the list.
async function loadMemberRooms(userId: number, roomId?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const rows = await db.select({ room: studyRooms, membership: studyRoomMembers, subject: subjects })
    .from(studyRoomMembers)
    .innerJoin(studyRooms, eq(studyRoomMembers.roomId, studyRooms.id))
    .innerJoin(subjects, eq(studyRooms.subjectId, subjects.id))
    .where(roomId === undefined ? eq(studyRoomMembers.userId, userId) : and(eq(studyRoomMembers.userId, userId), eq(studyRooms.id, roomId)))
    .orderBy(desc(studyRooms.createdAt));
  const roomIds = rows.map((row) => row.room.id);
  const [members, goals] = await Promise.all([
    roomIds.length ? db.select().from(studyRoomMembers).where(inArray(studyRoomMembers.roomId, roomIds)) : Promise.resolve([]),
    roomIds.length ? db.select().from(studyRoomGoals).where(inArray(studyRoomGoals.roomId, roomIds)).orderBy(asc(studyRoomGoals.createdAt)) : Promise.resolve([]),
  ]);
  return rows.map(({ room, membership, subject }) => {
    const roomGoals = goals.filter((goal) => goal.roomId === room.id);
    const completedGoals = roomGoals.filter((goal) => goal.isDone).length;
    return {
      ...room,
      labels: parseRoomLabels(room.labelsJson),
      subjectTitle: subject.title,
      myRole: membership.role,
      memberCount: members.filter((member) => member.roomId === room.id).length,
      goals: roomGoals,
      goalCount: roomGoals.length,
      completedGoalCount: completedGoals,
      completionPercent: roomGoals.length ? Math.round((completedGoals / roomGoals.length) * 100) : 0,
    };
  });
}

export async function listStudyRooms(userId: number) {
  return loadMemberRooms(userId);
}

export async function joinStudyRoom(userId: number, inviteCode: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const room = (await db.select().from(studyRooms).where(and(eq(studyRooms.inviteCode, inviteCode), eq(studyRooms.isActive, true))).limit(1))[0];
  if (!room) throw new Error("Study room not found");
  // The unique (roomId, userId) index decides, not a prior read: two joins at
  // once used to both see "not a member" and the second hit the constraint.
  // An existing member keeps the role they already have.
  await db.insert(studyRoomMembers).values({ roomId: room.id, userId, role: "member" })
    .onConflictDoNothing({ target: [studyRoomMembers.roomId, studyRoomMembers.userId] });
  return { roomId: room.id };
}

export async function createStudyRoomGoal(input: { userId: number; roomId: number; title: string; dueAt?: Date | null }) {
  await assertRoomMembership(input.userId, input.roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const inserted = await db.insert(studyRoomGoals).values({ roomId: input.roomId, createdBy: input.userId, title: input.title, dueAt: input.dueAt ?? null }).returning({ id: studyRoomGoals.id });
  return { id: inserted[0]?.id ?? null };
}

export async function toggleStudyRoomGoal(userId: number, roomId: number, goalId: number) {
  await assertRoomMembership(userId, roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const goal = (await db.select().from(studyRoomGoals).where(and(eq(studyRoomGoals.id, goalId), eq(studyRoomGoals.roomId, roomId))).limit(1))[0];
  if (!goal) throw new Error("Room goal not found");
  const isDone = !goal.isDone;
  await db.update(studyRoomGoals).set({ isDone, completedAt: isDone ? new Date() : null }).where(and(eq(studyRoomGoals.id, goalId), eq(studyRoomGoals.roomId, roomId)));
}

export async function setStudyRoomLeader(input: { ownerId: number; roomId: number; userId: number; makeLeader: boolean }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const room = (await db.select().from(studyRooms).where(and(eq(studyRooms.id, input.roomId), eq(studyRooms.ownerId, input.ownerId))).limit(1))[0];
  if (!room) throw new Error("Room owner authorization required");
  const member = (await db.select().from(studyRoomMembers).where(and(eq(studyRoomMembers.roomId, input.roomId), eq(studyRoomMembers.userId, input.userId))).limit(1))[0];
  if (!member || member.role === "owner") throw new Error("Only a room member can become leader");
  await db.update(studyRoomMembers).set({ role: input.makeLeader ? "leader" : "member" }).where(and(eq(studyRoomMembers.roomId, input.roomId), eq(studyRoomMembers.userId, input.userId)));
  return { roomId: input.roomId, userId: input.userId, role: input.makeLeader ? "leader" : "member" };
}

export async function updateCompletedRoomSessionNotes(input: { userId: number; roomId: number; sessionId: number; meetingNotes: string }) {
  const membership = await assertRoomMembership(input.userId, input.roomId);
  if (membership.role !== "owner" && membership.role !== "leader") throw new Error("Room leader authorization required");
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const session = (await db.select().from(studyRoomSessions).where(and(eq(studyRoomSessions.id, input.sessionId), eq(studyRoomSessions.roomId, input.roomId), eq(studyRoomSessions.status, "completed"))).limit(1))[0];
  if (!session) throw new Error("Completed room session not found");
  await db.update(studyRoomSessions).set({ meetingNotes: input.meetingNotes }).where(and(eq(studyRoomSessions.id, input.sessionId), eq(studyRoomSessions.roomId, input.roomId)));
  return { ...session, meetingNotes: input.meetingNotes };
}

export async function leaveStudyRoom(userId: number, roomId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const membership = (await db.select().from(studyRoomMembers).where(and(eq(studyRoomMembers.roomId, roomId), eq(studyRoomMembers.userId, userId))).limit(1))[0];
  if (!membership) throw new Error("Membership not found");
  if (membership.role === "owner") throw new Error("Room owner cannot leave the room");
  await db.delete(studyRoomMembers).where(and(eq(studyRoomMembers.roomId, roomId), eq(studyRoomMembers.userId, userId)));
}

// Labels are the leader's to set: the same owner-or-leader bar the rest of the
// room's shared surface uses.
export async function setStudyRoomLabels(input: { userId: number; roomId: number; labels: string[] }) {
  const membership = await assertRoomMembership(input.userId, input.roomId);
  if (membership.role !== "owner" && membership.role !== "leader") throw new Error("Room leader authorization required");
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const labelsJson = serializeRoomLabels(input.labels);
  await db.update(studyRooms).set({ labelsJson }).where(eq(studyRooms.id, input.roomId));
  return { roomId: input.roomId, labels: parseRoomLabels(labelsJson) };
}

export async function setStudyRoomDiscoverable(input: { userId: number; roomId: number; isDiscoverable: boolean }) {
  const membership = await assertRoomMembership(input.userId, input.roomId);
  if (membership.role !== "owner" && membership.role !== "leader") throw new Error("Room leader authorization required");
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(studyRooms).set({ isDiscoverable: input.isDiscoverable }).where(eq(studyRooms.id, input.roomId));
  return { roomId: input.roomId, isDiscoverable: input.isDiscoverable };
}

// FR-ROM-08: rooms a classmate leads, shown so they can be found — never so
// they can be entered. The payload carries no invite code on purpose; joining
// still goes through `joinStudyRoom` with the code, unchanged by this feature.
export async function listSuggestedStudyRooms(userId: number, limit = 12) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const viewerProfile = (await db.select().from(academicProfiles).where(eq(academicProfiles.userId, userId)).limit(1))[0];
  if (!viewerProfile) {
    return { rooms: [], narrowedBy: null, scopeLabel: null, reason: "no_profile" as const };
  }
  const viewer: DiscoveryScope = {
    college: viewerProfile.college,
    department: viewerProfile.department,
    academicYear: viewerProfile.academicYear,
  };
  const mine = (await db.select({ roomId: studyRoomMembers.roomId }).from(studyRoomMembers).where(eq(studyRoomMembers.userId, userId))).map((row) => row.roomId);
  const rows = await db
    .select({
      id: studyRooms.id,
      title: studyRooms.title,
      roomType: studyRooms.roomType,
      labelsJson: studyRooms.labelsJson,
      createdAt: studyRooms.createdAt,
      leaderName: users.name,
      subjectTitle: subjects.title,
      college: academicProfiles.college,
      department: academicProfiles.department,
      academicYear: academicProfiles.academicYear,
    })
    .from(studyRooms)
    .innerJoin(academicProfiles, eq(academicProfiles.userId, studyRooms.ownerId))
    .innerJoin(users, eq(users.id, studyRooms.ownerId))
    .leftJoin(subjects, eq(subjects.id, studyRooms.subjectId))
    // Same college only — scoped in the query, never widened afterwards.
    .where(and(
      eq(studyRooms.isActive, true),
      eq(studyRooms.isDiscoverable, true),
      sql`lower(btrim(${academicProfiles.college})) = ${viewer.college.replace(/\s+/g, " ").trim().toLowerCase()}`,
      // Already a member? Then it is not a suggestion, it is one of yours.
      mine.length ? notInArray(studyRooms.id, mine) : undefined
    ))
    .orderBy(desc(studyRooms.createdAt))
    .limit(60);
  const candidates = rows.map((row) => ({
    ...row,
    scope: { college: row.college, department: row.department, academicYear: row.academicYear },
  }));
  const { rooms: narrowed, narrowedBy } = narrowSuggestions(viewer, candidates);
  const shortlist = narrowed.slice(0, limit);
  const roomIds = shortlist.map((room) => room.id);
  const members = roomIds.length
    ? await db.select({ roomId: studyRoomMembers.roomId }).from(studyRoomMembers).where(inArray(studyRoomMembers.roomId, roomIds))
    : [];
  return {
    narrowedBy,
    scopeLabel: describeNarrowing(narrowedBy, viewer),
    reason: null,
    rooms: shortlist.map((room) => ({
      id: room.id,
      title: room.title,
      roomType: room.roomType,
      labels: parseRoomLabels(room.labelsJson),
      subjectTitle: room.subjectTitle,
      leaderName: room.leaderName,
      department: room.department,
      academicYear: room.academicYear,
      memberCount: members.filter((member) => member.roomId === room.id).length,
      // No inviteCode, by design. Seeing a room is not being able to enter it.
    })),
  };
}

export async function getStudyRoom(userId: number, roomId: number) {
  const room = (await loadMemberRooms(userId, roomId))[0];
  if (!room) throw new Error("Study room not found");
  return room;
}

function serializeBoardPage(
  page: typeof studyRoomBoardPages.$inferSelect,
  editorName: string | null
) {
  return {
    id: page.id,
    roomId: page.roomId,
    title: page.title,
    kind: parsePageKind(page.kind),
    sortOrder: page.sortOrder,
    blocks: sanitizeRoomBoardBlocks(safeParseBlocks(page.blocksJson)),
    updatedBy: page.updatedBy,
    updatedByName: editorName,
    updatedAt: page.updatedAt,
  };
}

function safeParseBlocks(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return defaultRoomBoardBlocks();
  }
}

async function ensureRoomBoardPages(roomId: number, userId: number, roomType: "course" | "capstone") {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const existing = await db.select().from(studyRoomBoardPages).where(eq(studyRoomBoardPages.roomId, roomId)).limit(1);
  if (existing.length) return;
  await db.insert(studyRoomBoardPages).values({
    roomId,
    title: "محضر الغرفة",
    kind: roomType === "capstone" ? "project" : "lecture",
    sortOrder: 0,
    blocksJson: JSON.stringify(defaultRoomBoardBlocks()),
    updatedBy: userId,
  });
}

async function assertBoardTreeRole(userId: number, roomId: number) {
  const membership = await assertRoomMembership(userId, roomId);
  if (!canManageRoomBoardTree(membership.role)) throw new Error("تعديل شجرة الصفحات للقائد والمالك");
  return membership;
}

export async function listRoomBoardPages(userId: number, roomId: number) {
  const membership = await assertRoomMembership(userId, roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const room = (await db.select().from(studyRooms).where(eq(studyRooms.id, roomId)).limit(1))[0];
  if (!room) throw new Error("Study room not found");
  await ensureRoomBoardPages(roomId, userId, room.roomType);
  const pages = await db.select().from(studyRoomBoardPages).where(eq(studyRoomBoardPages.roomId, roomId)).orderBy(asc(studyRoomBoardPages.sortOrder), asc(studyRoomBoardPages.id));
  const editorIds = Array.from(new Set(pages.map((page) => page.updatedBy).filter((id): id is number => Boolean(id))));
  const editors = editorIds.length
    ? await db.select({ id: users.id, name: users.name }).from(users).where(inArray(users.id, editorIds))
    : [];
  const names = new Map(editors.map((editor) => [editor.id, editor.name]));
  return {
    role: membership.role,
    canManageTree: canManageRoomBoardTree(membership.role),
    pages: pages.map((page) => serializeBoardPage(page, page.updatedBy ? names.get(page.updatedBy) ?? null : null)),
  };
}

type DbHandle = NonNullable<Awaited<ReturnType<typeof getDb>>>;
type TxHandle = Parameters<Parameters<DbHandle["transaction"]>[0]>[0];

/** Serialise writers on one room for the rest of the transaction. */
async function lockStudyRoom(tx: TxHandle, roomId: number) {
  const room = (await tx.select({ id: studyRooms.id }).from(studyRooms).where(eq(studyRooms.id, roomId)).for("update"))[0];
  if (!room) throw new Error("Study room not found");
}

async function countBoardPages(tx: TxHandle, roomId: number) {
  const row = (await tx.select({ value: count() }).from(studyRoomBoardPages).where(eq(studyRoomBoardPages.roomId, roomId)))[0];
  return Number(row?.value ?? 0);
}

export async function createRoomBoardPage(input: {
  userId: number;
  roomId: number;
  title?: string;
  kind: "lecture" | "exam" | "project";
  template?: string | null;
}) {
  await assertBoardTreeRole(input.userId, input.roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const templateId = parseBoardTemplateId(input.template);
  const template = templateId ? ROOM_BOARD_TEMPLATES.find((item) => item.id === templateId) : null;
  const title = input.title?.trim() || template?.title || "صفحة جديدة";
  const kind = template?.kind ?? input.kind;
  const blocks = templateId ? blocksForTemplate(templateId) : defaultRoomBoardBlocks();
  // The room row is the lock: two creates at once both counted 19 and both
  // inserted, landing the room on 21 pages.
  return db.transaction(async (tx) => {
    await lockStudyRoom(tx, input.roomId);
    const pageCount = await countBoardPages(tx, input.roomId);
    if (pageCount >= ROOM_BOARD_PAGE_LIMIT) throw new Error("اكتملت صفحات الغرفة العشرين");
    const inserted = await tx.insert(studyRoomBoardPages).values({
      roomId: input.roomId,
      title,
      kind,
      sortOrder: pageCount,
      blocksJson: JSON.stringify(blocks),
      updatedBy: input.userId,
    }).returning({ id: studyRoomBoardPages.id });
    return { id: inserted[0]?.id ?? null };
  });
}

export async function listRoomRoster(userId: number, roomId: number) {
  await assertRoomMembership(userId, roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const rows = await db.select({
    id: users.id,
    name: users.name,
    role: studyRoomMembers.role,
  })
    .from(studyRoomMembers)
    .innerJoin(users, eq(users.id, studyRoomMembers.userId))
    .where(eq(studyRoomMembers.roomId, roomId));
  return rows.map((row) => ({
    id: row.id,
    name: row.name || "رفيق",
    role: row.role,
  }));
}

export async function renameRoomBoardPage(input: { userId: number; roomId: number; pageId: number; title: string; kind: "lecture" | "exam" | "project" }) {
  await assertBoardTreeRole(input.userId, input.roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const page = (await db.select().from(studyRoomBoardPages).where(and(eq(studyRoomBoardPages.id, input.pageId), eq(studyRoomBoardPages.roomId, input.roomId))).limit(1))[0];
  if (!page) throw new Error("Board page not found");
  await db.update(studyRoomBoardPages).set({ title: input.title, kind: input.kind, updatedBy: input.userId }).where(eq(studyRoomBoardPages.id, input.pageId));
  return { success: true };
}

export async function deleteRoomBoardPage(input: { userId: number; roomId: number; pageId: number }) {
  await assertBoardTreeRole(input.userId, input.roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  // Locked on the room for the same reason as create: two deletes at once each
  // saw two pages and together left the room with none.
  return db.transaction(async (tx) => {
    await lockStudyRoom(tx, input.roomId);
    if ((await countBoardPages(tx, input.roomId)) <= 1) throw new Error("تبقى صفحة واحدة على الأقل");
    const page = (await tx.select({ id: studyRoomBoardPages.id }).from(studyRoomBoardPages).where(and(eq(studyRoomBoardPages.id, input.pageId), eq(studyRoomBoardPages.roomId, input.roomId))).limit(1))[0];
    if (!page) throw new Error("Board page not found");
    await tx.delete(studyRoomBoardPages).where(eq(studyRoomBoardPages.id, input.pageId));
    return { success: true };
  });
}

export async function saveRoomBoardPage(input: { userId: number; roomId: number; pageId: number; blocks: unknown }) {
  await assertRoomMembership(input.userId, input.roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const page = (await db.select().from(studyRoomBoardPages).where(and(eq(studyRoomBoardPages.id, input.pageId), eq(studyRoomBoardPages.roomId, input.roomId))).limit(1))[0];
  if (!page) throw new Error("Board page not found");
  const blocks = sanitizeRoomBoardBlocks(input.blocks);
  await db.update(studyRoomBoardPages).set({ blocksJson: JSON.stringify(blocks), updatedBy: input.userId }).where(eq(studyRoomBoardPages.id, input.pageId));
  await touchRoomBoardPresence({ userId: input.userId, roomId: input.roomId, pageId: input.pageId });
  return { blocks };
}

export async function appendRoomSessionToBoard(input: { userId: number; roomId: number; pageId: number; sessionId: number }) {
  const membership = await assertRoomMembership(input.userId, input.roomId);
  if (!canManageRoomBoardTree(membership.role)) throw new Error("إلحاق المحضر للقائد والمالك");
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const session = (await db.select().from(studyRoomSessions).where(and(eq(studyRoomSessions.id, input.sessionId), eq(studyRoomSessions.roomId, input.roomId), eq(studyRoomSessions.status, "completed"))).limit(1))[0];
  if (!session) throw new Error("Completed room session not found");
  // Read-modify-write of blocksJson under a row lock, so a concurrent append
  // cannot read the same blocks and have one of the two notes silently lost.
  return db.transaction(async (tx) => {
    const page = (await tx.select().from(studyRoomBoardPages).where(and(eq(studyRoomBoardPages.id, input.pageId), eq(studyRoomBoardPages.roomId, input.roomId))).for("update"))[0];
    if (!page) throw new Error("Board page not found");
    const blocks = appendMeetingNotesBlock(safeParseBlocks(page.blocksJson) as RoomBoardBlock[], {
      goal: session.goal,
      notes: session.meetingNotes ?? "",
      at: session.completedAt ?? new Date(),
    });
    await tx.update(studyRoomBoardPages).set({ blocksJson: JSON.stringify(blocks), updatedBy: input.userId }).where(eq(studyRoomBoardPages.id, input.pageId));
    return { blocks };
  });
}

export async function listRoomSubjectPins(userId: number, roomId: number) {
  await assertRoomMembership(userId, roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const room = (await db.select().from(studyRooms).where(eq(studyRooms.id, roomId)).limit(1))[0];
  if (!room) throw new Error("Study room not found");
  return db.select({ id: subjectItems.id, title: subjectItems.title, itemType: subjectItems.itemType })
    .from(subjectItems)
    .where(eq(subjectItems.subjectId, room.subjectId))
    .orderBy(asc(subjectItems.createdAt));
}

export async function touchRoomBoardPresence(input: { userId: number; roomId: number; pageId?: number | null }) {
  await assertRoomMembership(input.userId, input.roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.insert(studyRoomBoardPresence).values({
    roomId: input.roomId,
    userId: input.userId,
    pageId: input.pageId ?? null,
    seenAt: new Date(),
  }).onConflictDoUpdate({ target: [studyRoomBoardPresence.roomId, studyRoomBoardPresence.userId],
    set: { pageId: input.pageId ?? null, seenAt: new Date() },
  });
  return { success: true };
}

export async function listRoomBoardPresence(userId: number, roomId: number) {
  await assertRoomMembership(userId, roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const since = new Date(Date.now() - ROOM_BOARD_PRESENCE_MS);
  const rows = await db.select({
    userId: studyRoomBoardPresence.userId,
    pageId: studyRoomBoardPresence.pageId,
    seenAt: studyRoomBoardPresence.seenAt,
    name: users.name,
  })
    .from(studyRoomBoardPresence)
    .innerJoin(users, eq(users.id, studyRoomBoardPresence.userId))
    .where(and(eq(studyRoomBoardPresence.roomId, roomId), gte(studyRoomBoardPresence.seenAt, since)));
  return rows.map((row) => ({
    userId: row.userId,
    pageId: row.pageId,
    name: row.name || "رفيق",
    isSelf: row.userId === userId,
  }));
}

async function assertRoomMembership(userId: number, roomId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const membership = (await db.select().from(studyRoomMembers).where(and(eq(studyRoomMembers.roomId, roomId), eq(studyRoomMembers.userId, userId))).limit(1))[0];
  if (!membership) throw new Error("Study room membership required");
  return membership;
}

function serializeRoomSession(session: typeof studyRoomSessions.$inferSelect) {
  const elapsedWhileRunning = session.status === "running" && session.startedAt
    ? Math.floor((Date.now() - session.startedAt.getTime()) / 1000)
    : 0;
  const elapsedSeconds = Math.min(session.durationSeconds, session.elapsedSeconds + elapsedWhileRunning);
  return {
    ...session,
    elapsedSeconds,
    remainingSeconds: Math.max(0, session.durationSeconds - elapsedSeconds),
    isExpired: elapsedSeconds >= session.durationSeconds,
  };
}

export async function getActiveRoomSession(userId: number, roomId: number) {
  await assertRoomMembership(userId, roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const session = (await db.select().from(studyRoomSessions)
    .where(and(eq(studyRoomSessions.roomId, roomId), inArray(studyRoomSessions.status, ["running", "paused"])))
    .orderBy(desc(studyRoomSessions.createdAt)).limit(1))[0];
  return session ? serializeRoomSession(session) : null;
}

export async function listCompletedRoomSessions(userId: number, roomId: number) {
  await assertRoomMembership(userId, roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.select().from(studyRoomSessions).where(and(eq(studyRoomSessions.roomId, roomId), eq(studyRoomSessions.status, "completed"))).orderBy(desc(studyRoomSessions.completedAt)).limit(10);
}

export async function createRoomSession(input: { userId: number; roomId: number; goal: string; activityType: string; meetingNotes?: string | null; durationMinutes: number }) {
  await assertRoomMembership(input.userId, input.roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.transaction(async (tx) => {
    // Without the room lock two opens at once both found no active session and
    // both inserted one; the second now waits and then sees the first.
    await lockStudyRoom(tx, input.roomId);
    const active = (await tx.select().from(studyRoomSessions)
      .where(and(eq(studyRoomSessions.roomId, input.roomId), inArray(studyRoomSessions.status, ["running", "paused"])))
      .limit(1))[0];
    if (active) throw new Error("هناك جلسة مؤقت مفتوحة بالفعل في هذه الغرفة");
    const inserted = await tx.insert(studyRoomSessions).values({
      roomId: input.roomId,
      createdBy: input.userId,
      goal: input.goal,
      activityType: input.activityType,
      meetingNotes: input.meetingNotes ?? null,
      durationSeconds: input.durationMinutes * 60,
      status: "paused",
    }).returning({ id: studyRoomSessions.id });
    const sessionId = inserted[0]?.id;
    if (!sessionId) throw new Error("Session creation failed");
    const session = (await tx.select().from(studyRoomSessions).where(eq(studyRoomSessions.id, sessionId)).limit(1))[0];
    if (!session) throw new Error("Session creation failed");
    return serializeRoomSession(session);
  });
}

async function updateRoomSession(userId: number, roomId: number, sessionId: number, action: "start" | "resume" | "pause" | "complete") {
  await assertRoomMembership(userId, roomId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.transaction(async (tx) => {
    const session = (await tx.select().from(studyRoomSessions)
      .where(and(eq(studyRoomSessions.id, sessionId), eq(studyRoomSessions.roomId, roomId))).limit(1))[0];
    if (!session) throw new Error("Session not found");
    if (session.status === "completed") throw new Error("Session already completed");
    if (action === "resume" && session.status !== "paused") throw new Error("Only paused sessions can be resumed");
    const now = new Date();
    const runningSeconds = session.status === "running" && session.startedAt
      ? Math.floor((now.getTime() - session.startedAt.getTime()) / 1000)
      : 0;
    const nextElapsed = Math.min(session.durationSeconds, session.elapsedSeconds + runningSeconds);
    const nextStatus = action === "start" || action === "resume" ? "running" : action === "pause" ? "paused" : "completed";
    const nextStartedAt = nextStatus === "running" ? now : null;
    await tx.update(studyRoomSessions).set({
      status: nextStatus,
      elapsedSeconds: nextElapsed,
      startedAt: nextStartedAt,
      completedAt: nextStatus === "completed" ? now : null,
    }).where(eq(studyRoomSessions.id, sessionId));

    const eventKind: "session_started" | "goal_completed" | null = nextStatus === "completed" ? "goal_completed" : nextStatus === "running" && session.status !== "running" ? "session_started" : null;
    if (eventKind) {
      const members = await tx.select({ userId: studyRoomMembers.userId }).from(studyRoomMembers)
        .where(eq(studyRoomMembers.roomId, roomId));
      const title = eventKind === "session_started" ? "بدأت جلسة الغرفة" : "اكتمل هدف الجلسة";
      const content = eventKind === "session_started" ? `بدأت جلسة «${session.goal}» لجميع أعضاء الغرفة.` : `أُنجز هدف «${session.goal}» في الغرفة.`;
      await tx.insert(roomNotificationEvents).values(members.map(({ userId }) => ({
        roomId,
        sessionId,
        recipientId: userId,
        kind: eventKind,
        title,
        content,
        dedupeKey: `room:${roomId}:session:${sessionId}:${eventKind}:${userId}`,
      }))).onConflictDoUpdate({ target: roomNotificationEvents.dedupeKey,
        set: { dedupeKey: sql`${roomNotificationEvents.dedupeKey}` },
      });
    }
    return serializeRoomSession({ ...session, status: nextStatus, elapsedSeconds: nextElapsed, startedAt: nextStartedAt, completedAt: nextStatus === "completed" ? now : null });
  });
}

export const startRoomSession = (userId: number, roomId: number, sessionId: number) => updateRoomSession(userId, roomId, sessionId, "start");
export const resumeRoomSession = (userId: number, roomId: number, sessionId: number) => updateRoomSession(userId, roomId, sessionId, "resume");
export const pauseRoomSession = (userId: number, roomId: number, sessionId: number) => updateRoomSession(userId, roomId, sessionId, "pause");
export const completeRoomSession = (userId: number, roomId: number, sessionId: number) => updateRoomSession(userId, roomId, sessionId, "complete");

export async function getProfileSummary(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [focus, tasks, worship, memberships, shareRows] = await Promise.all([
    db.select().from(focusSessions).where(eq(focusSessions.userId, userId)).orderBy(desc(focusSessions.completedAt)),
    db.select().from(dailyTasks).where(and(eq(dailyTasks.userId, userId), eq(dailyTasks.isDone, true))),
    db.select().from(dailyWorship).where(eq(dailyWorship.userId, userId)),
    db.select().from(studyRoomMembers).where(eq(studyRoomMembers.userId, userId)),
    db.select({ shareToken: achievementShares.shareToken }).from(achievementShares).where(eq(achievementShares.userId, userId)),
  ]);
  const myTokens = shareRows.map((row) => row.shareToken).filter((t): t is string => Boolean(t));
  const referralsRow = myTokens.length
    ? (await db.select({ total: count() }).from(users).where(inArray(users.referredByShareToken, myTokens)))[0]
    : null;
  const referralsCount = Number(referralsRow?.total ?? 0);
  const roomIds = memberships.map((membership) => membership.roomId);
  const roomSessions = roomIds.length
    ? await db.select().from(studyRoomSessions).where(and(inArray(studyRoomSessions.roomId, roomIds), eq(studyRoomSessions.status, "completed"))).orderBy(desc(studyRoomSessions.completedAt))
    : [];
  const personalMinutes = focus.reduce((sum, session) => sum + session.durationMinutes, 0);
  const roomMinutes = roomSessions.reduce((sum, session) => sum + Math.round(session.elapsedSeconds / 60), 0);
  const activeDays = new Set(focus.map((session) => cairoDateKey(session.completedAt))).size;
  const achievements = [
    { id: "first-session", ...ACHIEVEMENT_DEFINITIONS["first-session"], unlocked: focus.length > 0 },
    { id: "five-sessions", ...ACHIEVEMENT_DEFINITIONS["five-sessions"], unlocked: focus.length >= 5 },
    { id: "three-hundred-minutes", ...ACHIEVEMENT_DEFINITIONS["three-hundred-minutes"], unlocked: personalMinutes + roomMinutes >= 300 },
    { id: "ten-tasks", ...ACHIEVEMENT_DEFINITIONS["ten-tasks"], unlocked: tasks.length >= 10 },
    { id: "good-guide", ...ACHIEVEMENT_DEFINITIONS["good-guide"], unlocked: referralsCount > 0 },
  ];
  return {
    totals: { personalSessions: focus.length, roomSessions: roomSessions.length, focusMinutes: personalMinutes + roomMinutes, completedTasks: tasks.length, activeDays, worshipDays: worship.length, referralsCount },
    recentSessions: [
      ...focus.slice(0, 10).map((session) => ({ id: `focus-${session.id}`, goal: session.goal, durationMinutes: session.durationMinutes, completedAt: session.completedAt, source: "جلسة شخصية" })),
      ...roomSessions.slice(0, 10).map((session) => ({ id: `room-${session.id}`, goal: session.goal, durationMinutes: Math.max(1, Math.round(session.elapsedSeconds / 60)), completedAt: session.completedAt ?? session.updatedAt, source: "غرفة مذاكرة" })),
    ].sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime()).slice(0, 12),
    achievements,
  };
}


type WeeklyTaskRow = { dateKey: string; isDone: boolean };
type WeeklyWorshipRow = {
  dateKey: string;
  fajrDone: boolean;
  dhuhrDone: boolean;
  asrDone: boolean;
  maghribDone: boolean;
  ishaDone: boolean;
  wirdPages: number;
};
type WeeklyFocusRow = { completedAt: Date; durationMinutes: number };

function dateKeyInTimezone(value: Date, timezone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(value);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    if (values.year && values.month && values.day) {
      return `${values.year}-${values.month}-${values.day}`;
    }
  } catch {
    // Fall back to Africa/Cairo / UTC ISO if an unexpected timezone reaches DB.
  }
  return cairoDateKey(value);
}

function calculateCurrentStreak(activeDateKeys: Set<string>, anchorDate: string) {
  let streak = 0;
  let cursor = anchorDate;
  while (activeDateKeys.has(cursor)) {
    streak += 1;
    cursor = addCalendarDays(cursor, -1);
  }
  return streak;
}

function addCalendarDays(dateKey: string, amount: number) {
  const date = new Date(`${dateKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function calculateWeeklyProgress(input: {
  weekStartDate: string;
  tasks: WeeklyTaskRow[];
  worship: WeeklyWorshipRow[];
  focusSessions: WeeklyFocusRow[];
  timezone?: string;
  anchorDate?: string;
  historicalActiveDateKeys?: string[];
}) {
  const timezone = input.timezone ?? "Africa/Cairo";
  const days = Array.from({ length: 7 }, (_, index) => addCalendarDays(input.weekStartDate, index));
  const daySummaries = days.map((dateKey) => {
    const completedTasks = input.tasks.filter((task) => task.dateKey === dateKey && task.isDone).length;
    const worship = input.worship.find((row) => row.dateKey === dateKey);
    const prayerCount = worship
      ? [worship.fajrDone, worship.dhuhrDone, worship.asrDone, worship.maghribDone, worship.ishaDone].filter(Boolean).length
      : 0;
    const focusMinutes = input.focusSessions
      .filter((session) => dateKeyInTimezone(session.completedAt, timezone) === dateKey)
      .reduce((total, session) => total + session.durationMinutes, 0);
    const worshipScore = prayerCount + ((worship?.wirdPages ?? 0) > 0 ? 1 : 0);
    return {
      dateKey,
      completedTasks,
      focusMinutes,
      prayerCount,
      wirdPages: worship?.wirdPages ?? 0,
      worshipScore,
      isActive: completedTasks > 0 || focusMinutes > 0 || worshipScore > 0,
    };
  });

  let streak = 0;
  for (let index = daySummaries.length - 1; index >= 0 && daySummaries[index].isActive; index -= 1) streak += 1;

  return {
    weekStartDate: input.weekStartDate,
    weekEndDate: days[days.length - 1],
    days: daySummaries,
    totals: {
      completedTasks: daySummaries.reduce((total, day) => total + day.completedTasks, 0),
      focusMinutes: daySummaries.reduce((total, day) => total + day.focusMinutes, 0),
      prayerCount: daySummaries.reduce((total, day) => total + day.prayerCount, 0),
      wirdPages: daySummaries.reduce((total, day) => total + day.wirdPages, 0),
      activeDays: daySummaries.filter((day) => day.isActive).length,
    },
    streak,
    currentStreak: calculateCurrentStreak(new Set([
      ...(input.historicalActiveDateKeys ?? []),
      ...daySummaries.filter((day) => day.isActive).map((day) => day.dateKey),
    ]), input.anchorDate ?? days[days.length - 1]),
    timezone,
  };
}

export function calculateWeeklyAnalytics(input: {
  weekStartDate: string;
  weekEndDate: string;
  timezone: string;
  days: Array<{ dateKey: string; focusMinutes: number; worshipScore: number; prayerCount: number; wirdPages: number }>;
  restCounts: Map<string, number>;
}) {
  const days = input.days.map((day) => {
    let label = day.dateKey;
    try {
      label = new Intl.DateTimeFormat("ar-EG", { timeZone: input.timezone, weekday: "short" }).format(
        new Date(`${day.dateKey}T12:00:00Z`)
      );
    } catch {
      label = new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", weekday: "short" }).format(
        new Date(`${day.dateKey}T12:00:00Z`)
      );
    }
    return {
      dateKey: day.dateKey,
      label,
      studyMinutes: day.focusMinutes,
      worshipScore: day.worshipScore,
      prayerCount: day.prayerCount,
      wirdPages: day.wirdPages,
      restSelections: input.restCounts.get(day.dateKey) ?? 0,
    };
  });
  return {
    weekStartDate: input.weekStartDate,
    weekEndDate: input.weekEndDate,
    timezone: input.timezone,
    days,
    totals: {
      studyMinutes: days.reduce((total, day) => total + day.studyMinutes, 0),
      worshipScore: days.reduce((total, day) => total + day.worshipScore, 0),
      restSelections: days.reduce((total, day) => total + day.restSelections, 0),
      activeDays: input.days.filter((day) => day.focusMinutes > 0 || day.worshipScore > 0).length,
    },
  };
}

export async function getWeeklyAnalytics(userId: number, weekStartDate: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const weekly = await getWeeklyProgress(userId, weekStartDate);
  const timezone = weekly.timezone;
  const weekEndDateExclusive = addCalendarDays(weekStartDate, 7);
  const activityStart = new Date(`${addCalendarDays(weekStartDate, -2)}T00:00:00Z`);
  const activityEnd = new Date(`${addCalendarDays(weekEndDateExclusive, 2)}T00:00:00Z`);
  const rests = await db.select({ createdAt: restSelections.createdAt }).from(restSelections).where(and(eq(restSelections.userId, userId), gte(restSelections.createdAt, activityStart), lt(restSelections.createdAt, activityEnd)));
  const restCounts = new Map<string, number>();
  rests.forEach((row) => {
    const key = dateKeyInTimezone(row.createdAt, timezone);
    restCounts.set(key, (restCounts.get(key) ?? 0) + 1);
  });
  return calculateWeeklyAnalytics({ weekStartDate: weekly.weekStartDate, weekEndDate: weekly.weekEndDate, timezone, days: weekly.days, restCounts });
}

export async function getWeeklyProgress(userId: number, weekStartDate: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const preference = await getNotificationPreference(userId);
  const timezone = preference?.timezone || "Africa/Cairo";
  const weekEndDateExclusive = addCalendarDays(weekStartDate, 7);
  const historyStartDate = addCalendarDays(weekStartDate, -45);
  const [tasks, worship, historicalTasks, historicalWorship, focusSessionRows] = await Promise.all([
    db.select({ dateKey: dailyTasks.dateKey, isDone: dailyTasks.isDone })
      .from(dailyTasks)
      .where(and(eq(dailyTasks.userId, userId), gte(dailyTasks.dateKey, weekStartDate), lt(dailyTasks.dateKey, weekEndDateExclusive))),
    db.select({
      dateKey: dailyWorship.dateKey,
      fajrDone: dailyWorship.fajrDone,
      dhuhrDone: dailyWorship.dhuhrDone,
      asrDone: dailyWorship.asrDone,
      maghribDone: dailyWorship.maghribDone,
      ishaDone: dailyWorship.ishaDone,
      wirdPages: dailyWorship.wirdPages,
    })
      .from(dailyWorship)
      .where(and(eq(dailyWorship.userId, userId), gte(dailyWorship.dateKey, weekStartDate), lt(dailyWorship.dateKey, weekEndDateExclusive))),
    db.select({ dateKey: dailyTasks.dateKey, isDone: dailyTasks.isDone })
      .from(dailyTasks)
      .where(and(eq(dailyTasks.userId, userId), gte(dailyTasks.dateKey, historyStartDate), lt(dailyTasks.dateKey, weekStartDate))),
    db.select({ dateKey: dailyWorship.dateKey, fajrDone: dailyWorship.fajrDone, dhuhrDone: dailyWorship.dhuhrDone, asrDone: dailyWorship.asrDone, maghribDone: dailyWorship.maghribDone, ishaDone: dailyWorship.ishaDone, wirdPages: dailyWorship.wirdPages })
      .from(dailyWorship)
      .where(and(eq(dailyWorship.userId, userId), gte(dailyWorship.dateKey, historyStartDate), lt(dailyWorship.dateKey, weekStartDate))),
    db.select({ completedAt: focusSessions.completedAt, durationMinutes: focusSessions.durationMinutes })
      .from(focusSessions)
      .where(and(eq(focusSessions.userId, userId), gte(focusSessions.completedAt, new Date(`${addCalendarDays(historyStartDate, -2)}T00:00:00Z`)))),
  ]);
  const anchorDate = dateKeyInTimezone(new Date(), timezone);
  const historicalActiveDateKeys = [
    ...historicalTasks.filter((task) => task.isDone).map((task) => task.dateKey),
    ...historicalWorship.filter((row) => row.fajrDone || row.dhuhrDone || row.asrDone || row.maghribDone || row.ishaDone || row.wirdPages > 0).map((row) => row.dateKey),
    ...focusSessionRows.map((session) => dateKeyInTimezone(session.completedAt, timezone)),
  ];
  return calculateWeeklyProgress({ weekStartDate, tasks, worship, focusSessions: focusSessionRows, timezone, anchorDate, historicalActiveDateKeys });
}
