// Postgres (Neon). Converted from MySQL: see docs/features/FEATURES.md for the
// notes on enums, identity columns and updatedAt.
import { sql } from "drizzle-orm";
import { boolean, date, foreignKey, index, integer, pgTable, real, serial, text, timestamp, unique, uniqueIndex, varchar } from "drizzle-orm/pg-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = pgTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: serial("id").primaryKey(),
  /**
   * Stable public identifier for the account, and the subject of the session
   * token. Generated locally at sign-up; it long predates password login and is
   * kept because every session and lookup is keyed on it.
   */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  /** Sign-in identity. Unique when present. */
  email: varchar("email", { length: 320 }),
  /** bcrypt hash. Null for accounts that predate password sign-in. */
  passwordHash: varchar("passwordHash", { length: 255 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: varchar("role", { length: 9 }).$type<"user" | "admin">().default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
  referredByShareToken: varchar("referredByShareToken", { length: 64 }),
  /** Telegram numeric id, as text: it exceeds 2^31 and must not become a number. */
  telegramUserId: text("telegramUserId"),
  telegramLinkedAt: timestamp("telegramLinkedAt"),
  /** Daily morning message delivered privately over Telegram (not the community group). */
  dailyMessageEnabled: boolean("dailyMessageEnabled").default(true).notNull(),
  /** Feature 8: the weekly report, delivered over Telegram rather than mail. */
  weeklyReportEnabled: boolean("weeklyReportEnabled").default(true).notNull(),
  /** Where Telegram notifications go: in_app (no Telegram), bot (private DM), or room (leader-approved room group). */
  telegramDeliveryMode: varchar("telegramDeliveryMode", { length: 12 }).$type<"in_app" | "bot" | "room">().default("bot").notNull(),
  telegramTargetRoomId: integer("telegramTargetRoomId"),
  telegramRoomApproval: varchar("telegramRoomApproval", { length: 12 }).$type<"none" | "pending" | "approved" | "rejected">().default("none").notNull(),
}, (table) => [
  index("users_createdAt_idx").on(table.createdAt),
  index("users_lastSignedIn_idx").on(table.lastSignedIn),
  index("users_referredByShareToken_idx").on(table.referredByShareToken),
  uniqueIndex("users_email_unique").on(table.email),
  // Partial unique in SQL (WHERE telegramUserId IS NOT NULL) so the many
  // unlinked accounts keep their NULLs; drizzle records the column here.
  index("users_telegram_user_id_idx").on(table.telegramUserId),
]);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const academicProfiles = pgTable("academic_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  userCategory: varchar("userCategory", { length: 20 }).$type<"student" | "graduate">().default("student").notNull(),
  studentLevel: varchar("studentLevel", { length: 20 }).$type<"high_school" | "university">(),
  university: varchar("university", { length: 180 }),
  college: varchar("college", { length: 180 }).notNull(),
  department: varchar("department", { length: 180 }).notNull(),
  academicYear: varchar("academicYear", { length: 80 }).notNull(),
  semester: varchar("semester", { length: 80 }).notNull(),
  highSchoolTrack: varchar("highSchoolTrack", { length: 80 }),
  jobTitle: varchar("jobTitle", { length: 160 }),
  workplace: varchar("workplace", { length: 180 }),
  bio: text("bio"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  uniqueIndex("academic_profiles_user_unique").on(table.userId),
  // Matches the discovery filter exactly (drizzle/0013_query_indexes.sql).
  index("academic_profiles_college_normalized_idx").on(sql`lower(btrim(${table.college}))`),
]);

export const notificationPreferences = pgTable("notification_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  focusEnabled: boolean("focusEnabled").default(false).notNull(),
  focusTime: varchar("focusTime", { length: 5 }),
  prayerEnabled: boolean("prayerEnabled").default(false).notNull(),
  prayerMinutesBefore: integer("prayerMinutesBefore").default(10).notNull(),
  locationCity: varchar("locationCity", { length: 120 }),
  locationCountry: varchar("locationCountry", { length: 120 }),
  timezone: varchar("timezone", { length: 80 }).default("Africa/Cairo").notNull(),
  scheduleCronTaskUid: varchar("schedule_cron_task_uid", { length: 65 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  index("notification_preferences_schedule_uid_idx").on(table.scheduleCronTaskUid),
  uniqueIndex("notification_preferences_user_unique").on(table.userId),
]);

export const reminderEvents = pgTable("reminder_events", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  preferenceId: integer("preferenceId").notNull().references(() => notificationPreferences.id, { onDelete: "cascade" }),
  kind: varchar("kind", { length: 30 }).notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  content: text("content").notNull(),
  dedupeKey: varchar("dedupeKey", { length: 180 }).notNull().unique(),
  scheduledFor: timestamp("scheduledFor").notNull(),
  seenAt: timestamp("seenAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("reminder_events_user_seen_idx").on(table.userId, table.seenAt)]);

export const academicTerms = pgTable("academic_terms", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 120 }).notNull(),
  startsAt: timestamp("startsAt").notNull(),
  endsAt: timestamp("endsAt").notNull(),
  isCurrent: boolean("isCurrent").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  index("academic_terms_user_idx").on(table.userId),
  unique("academic_terms_id_user_unique").on(table.id, table.userId),
]);

export const subjects = pgTable("subjects", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  termId: integer("termId"),
  title: varchar("title", { length: 160 }).notNull(),
  color: varchar("color", { length: 20 }).default("#8e607c").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("subjects_user_idx").on(table.userId),
  index("subjects_term_idx").on(table.termId),
  unique("subjects_id_user_unique").on(table.id, table.userId),
  foreignKey({ columns: [table.termId, table.userId], foreignColumns: [academicTerms.id, academicTerms.userId], name: "subjects_term_owner_fk" }),
]);

export const subjectItems = pgTable("subject_items", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  subjectId: integer("subjectId").notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  itemType: varchar("itemType", { length: 20 }).notNull(),
  status: varchar("status", { length: 20 }).default("planned").notNull(),
  targetMinutes: integer("targetMinutes").default(120).notNull(),
  scheduledFor: timestamp("scheduledFor"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("subject_items_subject_idx").on(table.subjectId),
  foreignKey({ columns: [table.subjectId, table.userId], foreignColumns: [subjects.id, subjects.userId], name: "subject_items_subject_owner_fk" }).onDelete("cascade"),
]);

export const academicExams = pgTable("academic_exams", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  subjectId: integer("subjectId").notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  scheduledFor: timestamp("scheduledFor").notNull(),
  status: varchar("status", { length: 20 }).default("planned").notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  index("academic_exams_subject_date_idx").on(table.subjectId, table.scheduledFor),
  index("academic_exams_user_date_idx").on(table.userId, table.scheduledFor),
  foreignKey({ columns: [table.subjectId, table.userId], foreignColumns: [subjects.id, subjects.userId], name: "academic_exams_subject_owner_fk" }).onDelete("cascade"),
]);

export const studyRooms = pgTable("study_rooms", {
  id: serial("id").primaryKey(),
  ownerId: integer("ownerId").notNull().references(() => users.id, { onDelete: "cascade" }),
  subjectId: integer("subjectId").notNull(),
  roomType: varchar("roomType", { length: 12 }).$type<"course" | "capstone">().default("course").notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  goal: varchar("goal", { length: 220 }).notNull(),
  // Specialization labels as a JSON string, the pattern blocksJson already set.
  labelsJson: text("labelsJson").default("[]").notNull(),
  // Controls whether the room appears in college-scoped suggestions.
  // Hiding it never changes invite-code joining or existing membership.
  isDiscoverable: boolean("isDiscoverable").default(true).notNull(),
  // Optional Telegram group chat ID linked by the room owner/leader for room-only alerts.
  telegramChatId: text("telegramChatId"),
  telegramLinkedAt: timestamp("telegramLinkedAt"),
  inviteCode: varchar("inviteCode", { length: 16 }).notNull().unique(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  index("study_rooms_owner_idx").on(table.ownerId),
  index("study_rooms_subject_idx").on(table.subjectId),
  index("study_rooms_active_created_idx").on(table.isActive, table.createdAt),
  foreignKey({ columns: [table.subjectId, table.ownerId], foreignColumns: [subjects.id, subjects.userId], name: "study_rooms_subject_owner_fk" }).onDelete("cascade"),
]);

export const studyRoomGoals = pgTable("study_room_goals", {
  id: serial("id").primaryKey(),
  roomId: integer("roomId").notNull().references(() => studyRooms.id, { onDelete: "cascade" }),
  createdBy: integer("createdBy").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 220 }).notNull(),
  dueAt: timestamp("dueAt"),
  isDone: boolean("isDone").default(false).notNull(),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("study_room_goals_room_idx").on(table.roomId)]);

export const studyRoomMembers = pgTable("study_room_members", {
  id: serial("id").primaryKey(),
  roomId: integer("roomId").notNull().references(() => studyRooms.id, { onDelete: "cascade" }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 10 }).$type<"owner" | "leader" | "member">().default("member").notNull(),
  joinedAt: timestamp("joinedAt").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("study_room_members_room_user_unique").on(table.roomId, table.userId),
  index("study_room_members_user_idx").on(table.userId),
]);

export const studyRoomSessions = pgTable("study_room_sessions", {
  id: serial("id").primaryKey(),
  roomId: integer("roomId").notNull().references(() => studyRooms.id, { onDelete: "cascade" }),
  createdBy: integer("createdBy").notNull().references(() => users.id, { onDelete: "cascade" }),
  goal: varchar("goal", { length: 220 }).notNull(),
  activityType: varchar("activityType", { length: 30 }).default("study").notNull(),
  meetingNotes: text("meetingNotes"),
  durationSeconds: integer("durationSeconds").notNull(),
  elapsedSeconds: integer("elapsedSeconds").default(0).notNull(),
  status: varchar("status", { length: 13 }).$type<"running" | "paused" | "completed">().default("paused").notNull(),
  // FR-ROM-11. Belongs to the session rather than the room: a room outlives its
  // sessions, so a lock stored on the room would survive the timer that set it
  // and leave the board frozen with nothing running.
  silentModeActive: boolean("silentModeActive").default(false).notNull(),
  startedAt: timestamp("startedAt"),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  index("study_room_sessions_room_status_idx").on(table.roomId, table.status),
  index("study_room_sessions_creator_idx").on(table.createdBy),
]);

export const studyRoomBoardPages = pgTable("study_room_board_pages", {
  id: serial("id").primaryKey(),
  roomId: integer("roomId").notNull().references(() => studyRooms.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 160 }).notNull(),
  kind: varchar("kind", { length: 11 }).$type<"lecture" | "exam" | "project">().default("lecture").notNull(),
  sortOrder: integer("sortOrder").default(0).notNull(),
  blocksJson: text("blocksJson").notNull(),
  updatedBy: integer("updatedBy").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  index("study_room_board_pages_room_idx").on(table.roomId, table.sortOrder),
]);

export const studyRoomBoardPresence = pgTable("study_room_board_presence", {
  id: serial("id").primaryKey(),
  roomId: integer("roomId").notNull().references(() => studyRooms.id, { onDelete: "cascade" }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  pageId: integer("pageId").references(() => studyRoomBoardPages.id, { onDelete: "set null" }),
  seenAt: timestamp("seenAt").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("study_room_board_presence_room_user_unique").on(table.roomId, table.userId),
  index("study_room_board_presence_seen_idx").on(table.roomId, table.seenAt),
]);

export const roomNotificationEvents = pgTable("room_notification_events", {
  id: serial("id").primaryKey(),
  roomId: integer("roomId").notNull().references(() => studyRooms.id, { onDelete: "cascade" }),
  sessionId: integer("sessionId").references(() => studyRoomSessions.id, { onDelete: "cascade" }),
  recipientId: integer("recipientId").notNull().references(() => users.id, { onDelete: "cascade" }),
  kind: varchar("kind", { length: 19 }).$type<"session_started" | "goal_completed">().notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  content: text("content").notNull(),
  dedupeKey: varchar("dedupeKey", { length: 180 }).notNull().unique(),
  seenAt: timestamp("seenAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("room_notification_recipient_seen_idx").on(table.recipientId, table.seenAt),
  index("room_notification_room_idx").on(table.roomId),
]);

// FR-ROM-11. One reflection per member per session, which is what lets the room
// tell "everyone has answered" from "still waiting" without a second counter.
export const roomSessionReflections = pgTable("room_session_reflections", {
  id: serial("id").primaryKey(),
  roomId: integer("roomId").notNull().references(() => studyRooms.id, { onDelete: "cascade" }),
  sessionId: integer("sessionId").notNull().references(() => studyRoomSessions.id, { onDelete: "cascade" }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  sessionDate: varchar("sessionDate", { length: 10 }).notNull(),
  reflectionText: varchar("reflectionText", { length: 140 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("room_session_reflections_session_user_unique").on(table.sessionId, table.userId),
  index("room_session_reflections_room_idx").on(table.roomId, table.sessionDate),
]);

// FR-ROM-14 stub. FR-ROM-11 promises the reflections are appended to a session
// summary, so the record it appends to has to exist even though the archived
// board page FR-ROM-14 describes is not built yet. Stored as JSON so filling in
// the rest of FR-ROM-14 does not need another migration.
export const roomSessionSummaries = pgTable("room_session_summaries", {
  id: serial("id").primaryKey(),
  roomId: integer("roomId").notNull().references(() => studyRooms.id, { onDelete: "cascade" }),
  sessionId: integer("sessionId").notNull().references(() => studyRoomSessions.id, { onDelete: "cascade" }).unique(),
  sessionDate: varchar("sessionDate", { length: 10 }).notNull(),
  summaryJson: text("summaryJson").notNull(),
  boardPageId: integer("boardPageId").references(() => studyRoomBoardPages.id, { onDelete: "set null" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [index("room_session_summaries_room_idx").on(table.roomId, table.sessionDate)]);

// FR-ROM-12. weekStart is the Monday of the ISO week in Africa/Cairo, so the
// weekly reset is a date comparison rather than a scheduled job — there is no
// cron on this project and NFR-CST-01 will not buy one.
export const roomWeeklyChallenges = pgTable("room_weekly_challenges", {
  id: serial("id").primaryKey(),
  roomId: integer("roomId").notNull().references(() => studyRooms.id, { onDelete: "cascade" }),
  challengeText: varchar("challengeText", { length: 220 }).notNull(),
  weekStart: varchar("weekStart", { length: 10 }).notNull(),
  createdBy: integer("createdBy").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  uniqueIndex("room_weekly_challenges_room_week_unique").on(table.roomId, table.weekStart),
]);

export const roomChallengeStatuses = pgTable("room_challenge_statuses", {
  id: serial("id").primaryKey(),
  challengeId: integer("challengeId").notNull().references(() => roomWeeklyChallenges.id, { onDelete: "cascade" }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: varchar("status", { length: 11 }).$type<"done" | "in_progress" | "missed">().notNull(),
  recordedDate: varchar("recordedDate", { length: 10 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  uniqueIndex("room_challenge_statuses_challenge_user_date_unique").on(table.challengeId, table.userId, table.recordedDate),
  index("room_challenge_statuses_challenge_date_idx").on(table.challengeId, table.recordedDate),
]);

// FR-ROM-15. One active future session per room, enforced by upsert on roomId:
// a room with two "next" sessions has no next session.
export const roomScheduledSessions = pgTable("room_scheduled_sessions", {
  id: serial("id").primaryKey(),
  roomId: integer("roomId").notNull().references(() => studyRooms.id, { onDelete: "cascade" }).unique(),
  scheduledAt: timestamp("scheduledAt", { withTimezone: true }).notNull(),
  createdBy: integer("createdBy").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [index("room_scheduled_sessions_at_idx").on(table.scheduledAt)]);

// FR-ROM-16. A row means absent; its absence means present. Midnight reset is
// then a date comparison, with nothing to run and nothing to clean up.
export const roomAbsences = pgTable("room_absences", {
  id: serial("id").primaryKey(),
  roomId: integer("roomId").notNull().references(() => studyRooms.id, { onDelete: "cascade" }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  absenceDate: varchar("absenceDate", { length: 10 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("room_absences_room_user_date_unique").on(table.roomId, table.userId, table.absenceDate),
  index("room_absences_room_date_idx").on(table.roomId, table.absenceDate),
]);

export const achievementShares = pgTable("achievement_shares", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  achievementId: varchar("achievementId", { length: 80 }).notNull(),
  visibility: varchar("visibility", { length: 11 }).$type<"private" | "link" | "public">().default("private").notNull(),
  shareToken: varchar("shareToken", { length: 64 }).unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  uniqueIndex("achievement_share_user_achievement_unique").on(table.userId, table.achievementId),
  index("achievement_share_visibility_idx").on(table.visibility),
]);

export const dailyTasks = pgTable("daily_tasks", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 220 }).notNull(),
  dateKey: varchar("dateKey", { length: 10 }).notNull(),
  prayerAnchor: varchar("prayerAnchor", { length: 20 }).default("anytime").notNull(),
  isDone: boolean("isDone").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("daily_tasks_user_date_idx").on(table.userId, table.dateKey)]);

export const quranWirdPreferences = pgTable("quran_wird_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  mode: varchar("mode", { length: 9 }).$type<"surah" | "juz" | "hizb">().default("surah").notNull(),
  targetNumber: integer("targetNumber").default(1).notNull(),
  reciter: varchar("reciter", { length: 12 }).$type<"minshawi" | "husary" | "banna">().default("minshawi").notNull(),
  openMushaf: boolean("openMushaf").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [uniqueIndex("quran_wird_preferences_user_unique").on(table.userId)]);

export const userSettings = pgTable("user_settings", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  theme: varchar("theme", { length: 9 }).$type<"light" | "dark">().default("light").notNull(),
  soundEnabled: boolean("soundEnabled").default(true).notNull(),
  soundVolume: integer("soundVolume").default(70).notNull(),
  primaryColor: varchar("primaryColor", { length: 7 }).default("#8e607c").notNull(),
  favoriteSheikhName: varchar("favoriteSheikhName", { length: 120 }),
  favoriteSheikhUrl: varchar("favoriteSheikhUrl", { length: 500 }),
  favoritePodcastName: varchar("favoritePodcastName", { length: 120 }),
  favoritePodcastUrl: varchar("favoritePodcastUrl", { length: 500 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [uniqueIndex("user_settings_user_unique").on(table.userId)]);

export const businessPlans = pgTable("business_plans", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  description: varchar("description", { length: 240 }),
  priceCents: integer("priceCents").default(0).notNull(),
  currency: varchar("currency", { length: 3 }).default("EGP").notNull(),
  durationDays: integer("durationDays").default(30).notNull(),
  kind: varchar("kind", { length: 16 }).$type<"individual" | "organization">().default("individual").notNull(),
  seatLimit: integer("seatLimit").default(1).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [index("business_plans_active_idx").on(table.isActive)]);

export const organizations = pgTable("organizations", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  ownerUserId: integer("ownerUserId").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  uniqueIndex("organizations_owner_unique").on(table.ownerUserId),
  index("organizations_owner_idx").on(table.ownerUserId),
]);

export const organizationMembers = pgTable("organization_members", {
  id: serial("id").primaryKey(),
  organizationId: integer("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 10 }).$type<"owner" | "member">().default("member").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("organization_members_org_user_unique").on(table.organizationId, table.userId),
  index("organization_members_user_idx").on(table.userId),
]);

export const userAccessGrants = pgTable("user_access_grants", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  planId: integer("planId").references(() => businessPlans.id, { onDelete: "set null" }),
  organizationId: integer("organizationId").references(() => organizations.id, { onDelete: "set null" }),
  source: varchar("source", { length: 9 }).$type<"paid" | "grant" | "org">().default("grant").notNull(),
  startsAt: timestamp("startsAt").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  isRevoked: boolean("isRevoked").default(false).notNull(),
  note: varchar("note", { length: 240 }),
  createdBy: integer("createdBy").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  index("user_access_grants_user_expiry_idx").on(table.userId, table.expiresAt),
  index("user_access_grants_active_idx").on(table.isRevoked, table.expiresAt),
  index("user_access_grants_org_idx").on(table.organizationId),
]);

export const businessDiscounts = pgTable("business_discounts", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 40 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  discountType: varchar("discountType", { length: 11 }).$type<"percent" | "fixed">().notNull(),
  value: integer("value").notNull(),
  startsAt: timestamp("startsAt").notNull(),
  endsAt: timestamp("endsAt").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdBy: integer("createdBy").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [index("business_discounts_active_window_idx").on(table.isActive, table.startsAt, table.endsAt)]);

// Holds every operator-configured identifier students are shown: the transfer
// numbers (kind "payment") and the support contact (kind "contact"). One table
// so there is one admin screen and one write path; `kind` keeps a contact
// number from ever being offered as somewhere to transfer money.
export const businessPaymentMethods = pgTable("business_payment_methods", {
  id: serial("id").primaryKey(),
  provider: varchar("provider", { length: 24 }).$type<"instapay" | "vodafone_cash" | "support_contact">().notNull().unique(),
  kind: varchar("kind", { length: 16 }).$type<"payment" | "contact">().default("payment").notNull(),
  displayName: varchar("displayName", { length: 80 }).notNull(),
  accountNumber: varchar("accountNumber", { length: 32 }).notNull(),
  isEnabled: boolean("isEnabled").default(false).notNull(),
  notes: varchar("notes", { length: 240 }),
  updatedBy: integer("updatedBy").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
});

// In-app support tickets. NFR-CST-01 rules out a helpdesk service and there is
// no mail provider, so a ticket is a row a student writes and an operator reads
// in the panel. Nothing leaves the database.
export const supportTickets = pgTable("support_tickets", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  subject: varchar("subject", { length: 120 }).notNull(),
  body: text("body").notNull(),
  status: varchar("status", { length: 20 }).$type<"open" | "in_review" | "resolved">().default("open").notNull(),
  adminNote: text("adminNote"),
  resolvedBy: integer("resolvedBy").references(() => users.id, { onDelete: "set null" }),
  resolvedAt: timestamp("resolvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  index("support_tickets_status_idx").on(table.status, table.createdAt),
  index("support_tickets_user_idx").on(table.userId, table.createdAt),
]);

// Single-use credentials for linking a Telegram account.
//
// A table rather than a value derived from the user id: a derived token is
// guessable, and whoever guessed it would own that student's Telegram link.
export const telegramLinkTokens = pgTable("telegram_link_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  // Null for a personal account link token; set when linking a study room's Telegram group.
  roomId: integer("roomId").references(() => studyRooms.id, { onDelete: "cascade" }),
  token: varchar("token", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  usedAt: timestamp("usedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("telegram_link_tokens_user_idx").on(table.userId, table.createdAt),
  index("telegram_link_tokens_expiry_idx").on(table.expiresAt),
]);

// Single-use password reset tokens delivered over Telegram (free channel, no SMTP).
// Only the SHA-256 hash is stored so a database read never exposes a live reset link.
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  usedAt: timestamp("usedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("password_reset_tokens_user_idx").on(table.userId, table.createdAt),
  index("password_reset_tokens_expiry_idx").on(table.expiresAt),
]);

// Feature 1: flashcards. SM-2 scheduling state lives on the card — the
// algorithm needs only the last interval, ease and repetition count, so a
// per-review history table would grow for data nothing reads.
export const flashcardDecks = pgTable("flashcard_decks", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  subject: text("subject"),
  cardCount: integer("cardCount").default(0).notNull(),
  shareToken: varchar("shareToken", { length: 64 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("flashcard_decks_user_idx").on(table.userId, table.createdAt)]);

export const flashcardCards = pgTable("flashcard_cards", {
  id: serial("id").primaryKey(),
  deckId: integer("deckId").notNull().references(() => flashcardDecks.id, { onDelete: "cascade" }),
  front: text("front").notNull(),
  back: text("back").notNull(),
  interval: integer("interval").default(1).notNull(),
  easeFactor: real("easeFactor").default(2.5).notNull(),
  repetitions: integer("repetitions").default(0).notNull(),
  nextReviewAt: timestamp("nextReviewAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("flashcard_cards_due_idx").on(table.deckId, table.nextReviewAt)]);

// Feature 2: exams and their generated study plans. The plan is materialised
// rather than derived on read, because a student ticks days off and a derived
// plan would lose every tick the moment the date or the daily hours changed.
export const examEntries = pgTable("exam_entries", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  subject: text("subject").notNull(),
  examDate: date("examDate").notNull(),
  hoursPerDay: real("hoursPerDay").default(2).notNull(),
  totalHours: integer("totalHours"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("exam_entries_user_date_idx").on(table.userId, table.examDate)]);

export const studyPlanDays = pgTable("study_plan_days", {
  id: serial("id").primaryKey(),
  examId: integer("examId").notNull().references(() => examEntries.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  hoursPlanned: real("hoursPlanned").notNull(),
  topic: text("topic"),
  completed: boolean("completed").default(false).notNull(),
}, (table) => [
  index("study_plan_days_exam_idx").on(table.examId, table.date),
  uniqueIndex("study_plan_days_exam_date_unique").on(table.examId, table.date),
]);

// Feature 4: GPA. semesterGpa is cached for display, but every figure the UI
// shows is recomputed from the courses — averaging stored averages ignores
// that a 21-credit semester should outweigh a 9-credit one.
export const gpaSemesters = pgTable("gpa_semesters", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  year: integer("year").notNull(),
  semesterGpa: real("semesterGpa"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("gpa_semesters_user_idx").on(table.userId, table.year)]);

export const gpaCourses = pgTable("gpa_courses", {
  id: serial("id").primaryKey(),
  semesterId: integer("semesterId").notNull().references(() => gpaSemesters.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  creditHours: integer("creditHours").notNull(),
  grade: text("grade"),
  gradePoints: real("gradePoints"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("gpa_courses_semester_idx").on(table.semesterId)]);

// Feature 5: the weekly timetable. Times are "HH:MM" wall clock, not instants.
export const universitySchedule = pgTable("university_schedule", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  dayOfWeek: integer("dayOfWeek").notNull(),
  startTime: text("startTime").notNull(),
  endTime: text("endTime").notNull(),
  subject: text("subject").notNull(),
  location: text("location"),
  type: text("type").default("lecture").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("university_schedule_user_day_idx").on(table.userId, table.dayOfWeek, table.startTime)]);

// Feature 7: links shared inside a room.
export const roomResources = pgTable("room_resources", {
  id: serial("id").primaryKey(),
  roomId: integer("roomId").notNull().references(() => studyRooms.id, { onDelete: "cascade" }),
  addedByUserId: integer("addedByUserId").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  url: text("url").notNull(),
  type: text("type").default("link").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("room_resources_room_idx").on(table.roomId, table.createdAt)]);

// Feature 9: read-only parent links. The token IS the credential — whoever
// holds the link sees the page — so revoking deletes the row rather than
// flagging it: a revoked link has to stop working, not merely be marked.
export const parentViewTokens = pgTable("parent_view_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  label: text("label").default("ولي الأمر").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  lastViewedAt: timestamp("lastViewedAt"),
}, (table) => [index("parent_view_tokens_user_idx").on(table.userId, table.createdAt)]);

export const businessAuditLogs = pgTable("business_audit_logs", {
  id: serial("id").primaryKey(),
  actorUserId: integer("actorUserId").notNull().references(() => users.id, { onDelete: "cascade" }),
  action: varchar("action", { length: 80 }).notNull(),
  targetType: varchar("targetType", { length: 80 }).notNull(),
  targetId: integer("targetId"),
  metadata: text("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("business_audit_actor_created_idx").on(table.actorUserId, table.createdAt), index("business_audit_target_idx").on(table.targetType, table.targetId)]);

export const subscriptionOrders = pgTable("subscription_orders", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  planId: integer("planId").notNull().references(() => businessPlans.id, { onDelete: "restrict" }),
  discountId: integer("discountId").references(() => businessDiscounts.id, { onDelete: "set null" }),
  provider: varchar("provider", { length: 17 }).$type<"instapay" | "vodafone_cash">().notNull(),
  status: varchar("status", { length: 13 }).$type<"pending" | "confirmed" | "rejected">().default("pending").notNull(),
  amountCents: integer("amountCents").notNull(),
  currency: varchar("currency", { length: 3 }).default("EGP").notNull(),
  transferReference: varchar("transferReference", { length: 80 }).notNull(),
  note: varchar("note", { length: 240 }),
  reviewedBy: integer("reviewedBy").references(() => users.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  index("subscription_orders_user_status_idx").on(table.userId, table.status),
  index("subscription_orders_status_created_idx").on(table.status, table.createdAt),
  // Not unique: see drizzle/0013_query_indexes.sql.
  index("subscription_orders_transfer_reference_idx").on(table.transferReference),
]);

export const dailyWorship = pgTable("daily_worship", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  dateKey: varchar("dateKey", { length: 10 }).notNull(),
  fajrDone: boolean("fajrDone").default(false).notNull(),
  dhuhrDone: boolean("dhuhrDone").default(false).notNull(),
  asrDone: boolean("asrDone").default(false).notNull(),
  maghribDone: boolean("maghribDone").default(false).notNull(),
  ishaDone: boolean("ishaDone").default(false).notNull(),
  wirdPages: integer("wirdPages").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [uniqueIndex("daily_worship_user_date_unique").on(table.userId, table.dateKey)]);

export const focusSessions = pgTable("focus_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  subjectId: integer("subjectId").references(() => subjects.id, { onDelete: "set null" }),
  subjectItemId: integer("subjectItemId").references(() => subjectItems.id, { onDelete: "set null" }),
  activityType: varchar("activityType", { length: 30 }).default("study").notNull(),
  goal: varchar("goal", { length: 220 }).notNull(),
  durationMinutes: integer("durationMinutes").notNull(),
  completedAt: timestamp("completedAt").defaultNow().notNull(),
}, (table) => [index("focus_sessions_user_completed_idx").on(table.userId, table.completedAt)]);

export const favoriteSources = pgTable("favorite_sources", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  subjectId: integer("subjectId").references(() => subjects.id, { onDelete: "set null" }),
  name: varchar("name", { length: 160 }).notNull(),
  sourceType: varchar("sourceType", { length: 30 }).notNull(),
  url: varchar("url", { length: 700 }).notNull(),
  openCount: integer("openCount").default(0).notNull(),
  lastOpenedAt: timestamp("lastOpenedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  index("favorite_sources_user_idx").on(table.userId),
  index("favorite_sources_subject_idx").on(table.subjectId),
]);

export const restSelections = pgTable("rest_selections", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  activityKey: varchar("activityKey", { length: 50 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("rest_selections_user_idx").on(table.userId)]);

export const canvasCards = pgTable("canvas_cards", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 160 }).notNull(),
  content: text("content"),
  cardType: varchar("cardType", { length: 20 }).default("note").notNull(),
  color: varchar("color", { length: 20 }).default("cream").notNull(),
  sortOrder: integer("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("canvas_cards_user_order_idx").on(table.userId, table.sortOrder)]);

export type UserSetting = typeof userSettings.$inferSelect;
export type BusinessPlan = typeof businessPlans.$inferSelect;
export type Organization = typeof organizations.$inferSelect;
export type OrganizationMember = typeof organizationMembers.$inferSelect;
export type UserAccessGrant = typeof userAccessGrants.$inferSelect;
export type BusinessDiscount = typeof businessDiscounts.$inferSelect;
export type BusinessPaymentMethod = typeof businessPaymentMethods.$inferSelect;
export type BusinessAuditLog = typeof businessAuditLogs.$inferSelect;
export type SupportTicket = typeof supportTickets.$inferSelect;
export type TelegramLinkToken = typeof telegramLinkTokens.$inferSelect;
export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type FlashcardDeck = typeof flashcardDecks.$inferSelect;
export type FlashcardCard = typeof flashcardCards.$inferSelect;
export type ExamEntry = typeof examEntries.$inferSelect;
export type StudyPlanDay = typeof studyPlanDays.$inferSelect;
export type GpaSemester = typeof gpaSemesters.$inferSelect;
export type GpaCourse = typeof gpaCourses.$inferSelect;
export type UniversityScheduleSlot = typeof universitySchedule.$inferSelect;
export type RoomResource = typeof roomResources.$inferSelect;
export type ParentViewToken = typeof parentViewTokens.$inferSelect;
export type SubscriptionOrder = typeof subscriptionOrders.$inferSelect;
export type AcademicProfile = typeof academicProfiles.$inferSelect;
export type NotificationPreference = typeof notificationPreferences.$inferSelect;
export type ReminderEvent = typeof reminderEvents.$inferSelect;
export type RoomNotificationEvent = typeof roomNotificationEvents.$inferSelect;
export type AchievementShare = typeof achievementShares.$inferSelect;
export type AcademicTerm = typeof academicTerms.$inferSelect;
export type Subject = typeof subjects.$inferSelect;
export type SubjectItem = typeof subjectItems.$inferSelect;
export type AcademicExam = typeof academicExams.$inferSelect;
export type FavoriteSource = typeof favoriteSources.$inferSelect;
export type StudyRoom = typeof studyRooms.$inferSelect;
export type StudyRoomGoal = typeof studyRoomGoals.$inferSelect;
export type StudyRoomMember = typeof studyRoomMembers.$inferSelect;
export type StudyRoomSession = typeof studyRoomSessions.$inferSelect;
export type StudyRoomBoardPage = typeof studyRoomBoardPages.$inferSelect;
export type StudyRoomBoardPresence = typeof studyRoomBoardPresence.$inferSelect;
export type RoomSessionReflection = typeof roomSessionReflections.$inferSelect;
export type RoomSessionSummary = typeof roomSessionSummaries.$inferSelect;
export type RoomWeeklyChallenge = typeof roomWeeklyChallenges.$inferSelect;
export type RoomChallengeStatus = typeof roomChallengeStatuses.$inferSelect;
export type RoomScheduledSession = typeof roomScheduledSessions.$inferSelect;
export type RoomAbsence = typeof roomAbsences.$inferSelect;
export type QuranWirdPreference = typeof quranWirdPreferences.$inferSelect;
export type DailyTask = typeof dailyTasks.$inferSelect;
export type DailyWorship = typeof dailyWorship.$inferSelect;
export type FocusSession = typeof focusSessions.$inferSelect;
export const cmsFieldOverrides = pgTable("cms_field_overrides", {
  id: serial("id").primaryKey(),
  pageKey: varchar("pageKey", { length: 64 }).notNull(),
  fieldKey: varchar("fieldKey", { length: 120 }).notNull(),
  value: text("value"),
  visible: boolean("visible").default(true).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  uniqueIndex("cms_field_overrides_page_field_unique").on(table.pageKey, table.fieldKey),
  index("cms_field_overrides_page_idx").on(table.pageKey),
]);

export const cmsPageSeo = pgTable("cms_page_seo", {
  id: serial("id").primaryKey(),
  pageKey: varchar("pageKey", { length: 64 }).notNull().unique(),
  title: varchar("title", { length: 180 }).notNull(),
  description: varchar("description", { length: 360 }).notNull(),
  keywords: varchar("keywords", { length: 360 }).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
});

export const cmsPageViews = pgTable("cms_page_views", {
  id: serial("id").primaryKey(),
  path: varchar("path", { length: 240 }).notNull(),
  visitorId: varchar("visitorId", { length: 64 }).notNull(),
  referrer: varchar("referrer", { length: 320 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("cms_page_views_path_idx").on(table.path),
  index("cms_page_views_visitor_idx").on(table.visitorId),
  index("cms_page_views_created_idx").on(table.createdAt),
]);

// Shared rate-limit counters for serverless instances (auth and checkout).
// Stored in Postgres so cold starts and parallel Vercel lambdas share one window.
export const rateLimitBuckets = pgTable("rate_limit_buckets", {
  key: varchar("key", { length: 160 }).primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("resetAt").notNull(),
}, (table) => [
  index("rate_limit_buckets_reset_idx").on(table.resetAt),
]);

export type CanvasCard = typeof canvasCards.$inferSelect;
export type CmsFieldOverride = typeof cmsFieldOverrides.$inferSelect;
export type CmsPageSeo = typeof cmsPageSeo.$inferSelect;
export type CmsPageView = typeof cmsPageViews.$inferSelect;
export type RateLimitBucket = typeof rateLimitBuckets.$inferSelect;
