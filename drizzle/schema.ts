// Postgres (Neon). Converted from MySQL: see docs/features/FEATURES.md for the
// notes on enums, identity columns and updatedAt.
import { boolean, foreignKey, index, integer, pgTable, serial, text, timestamp, unique, uniqueIndex, varchar } from "drizzle-orm/pg-core";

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
}, (table) => [
  index("users_createdAt_idx").on(table.createdAt),
  index("users_lastSignedIn_idx").on(table.lastSignedIn),
  index("users_referredByShareToken_idx").on(table.referredByShareToken),
  uniqueIndex("users_email_unique").on(table.email),
]);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const academicProfiles = pgTable("academic_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  college: varchar("college", { length: 180 }).notNull(),
  department: varchar("department", { length: 180 }).notNull(),
  academicYear: varchar("academicYear", { length: 80 }).notNull(),
  semester: varchar("semester", { length: 80 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [uniqueIndex("academic_profiles_user_unique").on(table.userId)]);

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
  inviteCode: varchar("inviteCode", { length: 16 }).notNull().unique(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  index("study_rooms_owner_idx").on(table.ownerId),
  index("study_rooms_subject_idx").on(table.subjectId),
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

export type CanvasCard = typeof canvasCards.$inferSelect;
export type CmsFieldOverride = typeof cmsFieldOverrides.$inferSelect;
export type CmsPageSeo = typeof cmsPageSeo.$inferSelect;
export type CmsPageView = typeof cmsPageViews.$inferSelect;
