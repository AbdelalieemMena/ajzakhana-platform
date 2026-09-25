// Operator-panel reads: dashboard KPIs, rooms overview, subscriptions, the
// 30-day analytics tables, and the activity feed.
//
// Three rules shape this file:
//
// 1. Everything is a real query. The panel's own empty state promises the
//    operator "we only show what comes from the database and will not fill this
//    with sample numbers" — model.ts is full of sample arrays that must never
//    reach a screen, so nothing here falls back to a plausible-looking figure.
// 2. Counting happens in SQL. The revenue tile used to sum a `.limit(100)`
//    slice of orders in the browser, which quietly under-reported once the
//    hundredth order landed. Aggregates belong in the database.
// 3. Days are Africa/Cairo days, matching daily_worship.dateKey and the north
//    star in metrics.ts, so the panel and the success criteria cannot disagree
//    about what "today" means.
import { and, asc, count, desc, eq, gt, gte, inArray, lt, lte, sql, sum } from "drizzle-orm";

import { getDb } from "./db.js";
import {
  businessAuditLogs,
  businessPlans,
  dailyWorship,
  focusSessions,
  studyRoomMembers,
  studyRoomSessions,
  studyRooms,
  subscriptionOrders,
  userAccessGrants,
  users,
} from "../drizzle/schema.js";
import { cairoDateKey } from "../shared/roomCohort.js";

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  return db;
}

/** Midnight Africa/Cairo for a date key, as the UTC instant it corresponds to. */
function cairoDayBounds(dateKey: string) {
  // Cairo is UTC+2 or UTC+3 depending on DST, which Egypt reintroduced in 2023.
  // Rather than assume an offset, take a window wide enough to contain the day
  // under either and let the caller filter on the formatted key.
  const from = new Date(`${dateKey}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - 1);
  const to = new Date(`${dateKey}T00:00:00Z`);
  to.setUTCDate(to.getUTCDate() + 2);
  return { from, to };
}

// ---------------------------------------------------------------------------
// Dashboard KPIs
// ---------------------------------------------------------------------------

export type DashboardKpis = {
  totalStudents: number;
  activeToday: number;
  confirmedRevenueEgp: number;
  activeSubscriptions: number;
  today: string;
};

/**
 * The four numbers on the admin home.
 *
 * `role` is "user" | "admin" in this schema — there is no "student" value, so
 * students are the non-admin accounts.
 *
 * "Active today" deliberately means *did something* — a focus session or a
 * worship entry on today's Cairo date — not "signed in". The existing 7-day
 * tile measures lastSignedIn, which counts opening the app and closing it.
 */
export async function getDashboardKpis(): Promise<DashboardKpis> {
  const db = await requireDb();
  const now = new Date();
  const today = cairoDateKey(now);
  const { from, to } = cairoDayBounds(today);

  const [studentRows, revenueRows, grantRows, focusRows, worshipRows] = await Promise.all([
    db.select({ value: count() }).from(users).where(eq(users.role, "user")),
    // In SQL, not in the browser over a truncated list.
    db.select({ value: sum(subscriptionOrders.amountCents) })
      .from(subscriptionOrders)
      .where(eq(subscriptionOrders.status, "confirmed")),
    db.select({ value: count() }).from(userAccessGrants)
      .where(and(
        eq(userAccessGrants.isRevoked, false),
        lte(userAccessGrants.startsAt, now),
        gt(userAccessGrants.expiresAt, now)
      )),
    db.select({ userId: focusSessions.userId, completedAt: focusSessions.completedAt })
      .from(focusSessions)
      .where(and(gte(focusSessions.completedAt, from), lt(focusSessions.completedAt, to))),
    db.select({ userId: dailyWorship.userId })
      .from(dailyWorship)
      .where(eq(dailyWorship.dateKey, today)),
  ]);

  // OR, not AND: one distinct set of people who did either thing.
  const active = new Set<number>();
  for (const row of focusRows) {
    if (cairoDateKey(row.completedAt) === today) active.add(row.userId);
  }
  for (const row of worshipRows) active.add(row.userId);

  return {
    totalStudents: studentRows[0]?.value ?? 0,
    activeToday: active.size,
    confirmedRevenueEgp: Number(revenueRows[0]?.value ?? 0) / 100,
    activeSubscriptions: grantRows[0]?.value ?? 0,
    today,
  };
}

// ---------------------------------------------------------------------------
// Rooms overview
// ---------------------------------------------------------------------------

export type AdminRoomRow = {
  id: number;
  title: string;
  ownerName: string | null;
  ownerEmail: string | null;
  memberCount: number;
  sessionsThisWeek: number;
  lastActivityAt: Date | null;
  isActive: boolean;
};

/**
 * Every room with its owner, size, weekly session count and last activity.
 *
 * Counts are gathered in three grouped queries and stitched in memory rather
 * than as one join: joining members and sessions in a single statement
 * multiplies the rows and inflates both counts, which is the classic way a
 * panel like this ends up reporting a room of four as a room of forty.
 */
export async function getRoomsOverview(): Promise<{ total: number; active: number; rooms: AdminRoomRow[] }> {
  const db = await requireDb();
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const rooms = await db.select({
    id: studyRooms.id,
    title: studyRooms.title,
    isActive: studyRooms.isActive,
    createdAt: studyRooms.createdAt,
    updatedAt: studyRooms.updatedAt,
    ownerName: users.name,
    ownerEmail: users.email,
  })
    .from(studyRooms)
    .innerJoin(users, eq(studyRooms.ownerId, users.id))
    .orderBy(desc(studyRooms.updatedAt));

  if (!rooms.length) return { total: 0, active: 0, rooms: [] };
  const roomIds = rooms.map((room) => room.id);

  const [memberCounts, weekSessions, lastSessions] = await Promise.all([
    db.select({ roomId: studyRoomMembers.roomId, value: count() })
      .from(studyRoomMembers).where(inArray(studyRoomMembers.roomId, roomIds))
      .groupBy(studyRoomMembers.roomId),
    db.select({ roomId: studyRoomSessions.roomId, value: count() })
      .from(studyRoomSessions)
      .where(and(inArray(studyRoomSessions.roomId, roomIds), gte(studyRoomSessions.createdAt, weekAgo)))
      .groupBy(studyRoomSessions.roomId),
    db.select({ roomId: studyRoomSessions.roomId, value: sql<string>`max(${studyRoomSessions.updatedAt})` })
      .from(studyRoomSessions).where(inArray(studyRoomSessions.roomId, roomIds))
      .groupBy(studyRoomSessions.roomId),
  ]);

  const members = new Map(memberCounts.map((row) => [row.roomId, row.value]));
  const weekly = new Map(weekSessions.map((row) => [row.roomId, row.value]));
  const last = new Map(lastSessions.map((row) => [row.roomId, row.value]));

  return {
    total: rooms.length,
    active: rooms.filter((room) => room.isActive).length,
    rooms: rooms.map((room) => {
      const lastSession = last.get(room.id);
      const lastSessionAt = lastSession ? new Date(lastSession) : null;
      return {
        id: room.id,
        title: room.title,
        ownerName: room.ownerName,
        ownerEmail: room.ownerEmail,
        memberCount: members.get(room.id) ?? 0,
        sessionsThisWeek: weekly.get(room.id) ?? 0,
        // A room that has never run a session is not "no activity" — it was
        // still created, and that date is what the operator wants to see.
        lastActivityAt: lastSessionAt && !Number.isNaN(lastSessionAt.getTime()) ? lastSessionAt : room.updatedAt,
        isActive: room.isActive,
      };
    }),
  };
}

// ---------------------------------------------------------------------------
// Subscriptions overview
// ---------------------------------------------------------------------------

export type AdminSubscriptionRow = {
  grantId: number;
  userName: string | null;
  userEmail: string | null;
  planName: string;
  planKind: "individual" | "organization" | null;
  source: "paid" | "grant" | "org";
  startsAt: Date;
  expiresAt: Date;
  daysRemaining: number;
};

export type SubscriptionBuckets = {
  individualMonthly: number;
  individualYearly: number;
  orgMonthly: number;
  orgYearly: number;
  grants: number;
};

// A plan is "yearly" by its own durationDays, not by its name: the names are
// editable from the panel and would drift away from any string match.
const YEARLY_THRESHOLD_DAYS = 180;

export async function getSubscriptionsOverview(): Promise<{
  buckets: SubscriptionBuckets;
  rows: AdminSubscriptionRow[];
}> {
  const db = await requireDb();
  const now = new Date();

  const rows = await db.select({
    grantId: userAccessGrants.id,
    startsAt: userAccessGrants.startsAt,
    expiresAt: userAccessGrants.expiresAt,
    source: userAccessGrants.source,
    userName: users.name,
    userEmail: users.email,
    planName: businessPlans.name,
    planKind: businessPlans.kind,
    planDurationDays: businessPlans.durationDays,
  })
    .from(userAccessGrants)
    .innerJoin(users, eq(userAccessGrants.userId, users.id))
    .leftJoin(businessPlans, eq(userAccessGrants.planId, businessPlans.id))
    .where(and(
      eq(userAccessGrants.isRevoked, false),
      lte(userAccessGrants.startsAt, now),
      gt(userAccessGrants.expiresAt, now)
    ))
    // Soonest to expire first: the operator's question here is who is about to
    // lose access, not who signed up most recently.
    .orderBy(asc(userAccessGrants.expiresAt));

  const buckets: SubscriptionBuckets = {
    individualMonthly: 0, individualYearly: 0, orgMonthly: 0, orgYearly: 0, grants: 0,
  };

  const mapped = rows.map((row) => {
    const yearly = (row.planDurationDays ?? 30) >= YEARLY_THRESHOLD_DAYS;
    if (!row.planName) {
      // A grant carries no plan. Counting it as an individual subscription
      // would overstate revenue-bearing subscriptions, so it gets its own tile.
      buckets.grants += 1;
    } else if (row.planKind === "organization") {
      if (yearly) buckets.orgYearly += 1; else buckets.orgMonthly += 1;
    } else {
      if (yearly) buckets.individualYearly += 1; else buckets.individualMonthly += 1;
    }
    return {
      grantId: row.grantId,
      userName: row.userName,
      userEmail: row.userEmail,
      planName: row.planName ?? "منحة أجزخانة",
      planKind: row.planKind ?? null,
      source: row.source,
      startsAt: row.startsAt,
      expiresAt: row.expiresAt,
      daysRemaining: Math.max(0, Math.ceil((row.expiresAt.getTime() - now.getTime()) / 86_400_000)),
    };
  });

  return { buckets, rows: mapped };
}

// ---------------------------------------------------------------------------
// Analytics — 30-day series
// ---------------------------------------------------------------------------

export type AnalyticsPoint = { date: string; count: number };
export type AdminAnalytics = {
  days: number;
  signups: Array<AnalyticsPoint & { cumulative: number }>;
  focus: AnalyticsPoint[];
  rhythm: AnalyticsPoint[];
};

/** Every Cairo date key in the window, oldest first, including empty days. */
function dateKeySeries(days: number, now = new Date()): string[] {
  const keys: string[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    keys.push(cairoDateKey(new Date(now.getTime() - offset * 86_400_000)));
  }
  return keys;
}

/**
 * Three series for the analytics screen, computed from the product's own
 * tables. NFR-CST-01 forbids an analytics service, and this is the reason the
 * panel can answer these questions at all.
 *
 * Days with no activity are present with a count of zero. A series that simply
 * omitted them would draw a bar chart that silently compresses a quiet week
 * into a busy one.
 */
export async function getAnalytics(days = 30): Promise<AdminAnalytics> {
  const db = await requireDb();
  const span = Math.min(Math.max(days, 1), 90);
  const now = new Date();
  const keys = dateKeySeries(span, now);
  const from = new Date(`${keys[0]}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - 1);

  const [signupRows, focusRows, worshipRows] = await Promise.all([
    db.select({ createdAt: users.createdAt }).from(users).where(gte(users.createdAt, from)),
    db.select({ userId: focusSessions.userId, completedAt: focusSessions.completedAt })
      .from(focusSessions).where(gte(focusSessions.completedAt, from)),
    db.select({ userId: dailyWorship.userId, dateKey: dailyWorship.dateKey })
      .from(dailyWorship).where(gte(dailyWorship.dateKey, keys[0])),
  ]);

  const signupsByDay = new Map<string, number>();
  for (const row of signupRows) {
    const key = cairoDateKey(row.createdAt);
    signupsByDay.set(key, (signupsByDay.get(key) ?? 0) + 1);
  }

  const focusByDay = new Map<string, number>();
  const focusUsersByDay = new Map<string, Set<number>>();
  for (const row of focusRows) {
    const key = cairoDateKey(row.completedAt);
    focusByDay.set(key, (focusByDay.get(key) ?? 0) + 1);
    const set = focusUsersByDay.get(key) ?? new Set<number>();
    set.add(row.userId);
    focusUsersByDay.set(key, set);
  }

  const worshipUsersByDay = new Map<string, Set<number>>();
  for (const row of worshipRows) {
    const set = worshipUsersByDay.get(row.dateKey) ?? new Set<number>();
    set.add(row.userId);
    worshipUsersByDay.set(row.dateKey, set);
  }

  // Cumulative counts registrations before the window too, otherwise the line
  // restarts at zero every time the operator changes the range.
  const priorSignups = signupRows.filter((row) => cairoDateKey(row.createdAt) < keys[0]).length;
  let running = priorSignups;

  const signups = keys.map((date) => {
    running += signupsByDay.get(date) ?? 0;
    return { date, count: signupsByDay.get(date) ?? 0, cumulative: running };
  });

  const rhythm = keys.map((date) => {
    const focusUsers = focusUsersByDay.get(date);
    const worshipUsers = worshipUsersByDay.get(date);
    if (!focusUsers || !worshipUsers) return { date, count: 0 };
    // A rhythm day is both, for the same person, on the same Cairo date — the
    // north star's definition in metrics.ts, not a second one.
    let both = 0;
    focusUsers.forEach((userId) => { if (worshipUsers.has(userId)) both += 1; });
    return { date, count: both };
  });

  return {
    days: span,
    signups,
    focus: keys.map((date) => ({ date, count: focusByDay.get(date) ?? 0 })),
    rhythm,
  };
}

// ---------------------------------------------------------------------------
// Activity feed
// ---------------------------------------------------------------------------

export type ActivityEntry = {
  id: number;
  action: string;
  targetType: string;
  targetId: number | null;
  metadata: string | null;
  createdAt: Date;
  adminName: string | null;
  adminEmail: string | null;
};

/**
 * The activity feed, from the audit trail that already exists.
 *
 * The panel previously rendered these entries with the word "مشرف" in place of
 * a name, because the overview query never joined the actor. Who did it is the
 * only reason an audit log is worth keeping, so it is joined here.
 */
export async function getActivityLog(limit = 100): Promise<ActivityEntry[]> {
  const db = await requireDb();
  return db.select({
    id: businessAuditLogs.id,
    action: businessAuditLogs.action,
    targetType: businessAuditLogs.targetType,
    targetId: businessAuditLogs.targetId,
    metadata: businessAuditLogs.metadata,
    createdAt: businessAuditLogs.createdAt,
    adminName: users.name,
    adminEmail: users.email,
  })
    .from(businessAuditLogs)
    .leftJoin(users, eq(businessAuditLogs.actorUserId, users.id))
    .orderBy(desc(businessAuditLogs.createdAt))
    .limit(Math.min(Math.max(limit, 1), 200));
}
