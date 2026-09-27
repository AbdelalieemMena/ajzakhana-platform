import { and, type AnyColumn, count, eq, gte, isNotNull, lt, sql } from "drizzle-orm";
import {
  achievementShares,
  cmsPageViews,
  dailyWorship,
  focusSessions,
  studyRoomMembers,
  subscriptionOrders,
  userAccessGrants,
  users,
} from "../drizzle/schema.js";
import { FUNNEL_TARGETS, REVIEW_LATENCY_TARGET_HOURS } from "../shared/successCriteria.js";
import { getDb } from "./db.js";

export type MetricWindow = { from: Date; to: Date; label: string };

/**
 * The Africa/Cairo calendar day of a timestamp column, as a YYYY-MM-DD string.
 * The columns are `timestamp without time zone` holding UTC, so a bare date()
 * buckets by the UTC day and puts a session at 01:00 Cairo on the day before —
 * the wrong day to compare with daily_worship.dateKey, which is a Cairo day.
 */
const cairoDay = (column: AnyColumn) =>
  sql<string>`to_char((${column} at time zone 'UTC') at time zone 'Africa/Cairo', 'YYYY-MM-DD')`;

export type MetricResult<T> = { ok: true; value: T } | { ok: false; error: string };

export function cairoWeekWindow(now = new Date()): MetricWindow {
  const day = now.getUTCDay();
  const mondayOffset = day === 0 ? 6 : day - 1;
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - mondayOffset));
  const to = new Date(from.getTime() + 7 * 24 * 60 * 60 * 1000);
  return { from, to, label: `${from.toISOString().slice(0, 10)} → ${to.toISOString().slice(0, 10)}` };
}

export function lastDaysWindow(days: number, now = new Date()): MetricWindow {
  const to = now;
  const from = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return { from, to, label: `آخر ${days} يومًا` };
}

export function computeDailySignups(createdAt: Date[], window: MetricWindow) {
  return createdAt.filter((at) => at >= window.from && at < window.to).length;
}

export function computeActiveUsers(lastSignedIn: Date[], window: MetricWindow) {
  return lastSignedIn.filter((at) => at >= window.from && at < window.to).length;
}

export function computeActivationCount(
  rows: Array<{ userId: number; focusDays: string[]; worshipDays: string[] }>
) {
  return rows.filter((row) => row.focusDays.some((day) => row.worshipDays.includes(day))).length;
}

export function computeNorthStar(
  rows: Array<{ lastSignedIn: Date; completeDays: string[] }>,
  window: MetricWindow
) {
  const active = rows.filter((row) => row.lastSignedIn >= window.from && row.lastSignedIn < window.to);
  if (!active.length) return 0;
  const fromKey = window.from.toISOString().slice(0, 10);
  const toKey = window.to.toISOString().slice(0, 10);
  const total = active.reduce((sum, row) => {
    return sum + row.completeDays.filter((day) => day >= fromKey && day < toKey).length;
  }, 0);
  return Number((total / active.length).toFixed(2));
}

export function computeRoomAdoption(input: { signups: number; joinedRoom: number }) {
  if (!input.signups) return 0;
  return Number((input.joinedRoom / input.signups).toFixed(2));
}

export function computeRepeatRoomRate(memberRoomCounts: number[]) {
  if (!memberRoomCounts.length) return 0;
  const repeats = memberRoomCounts.filter((count) => count >= 2).length;
  return Number((repeats / memberRoomCounts.length).toFixed(2));
}

export function computeOrdersByStatus(rows: Array<{ status: string }>) {
  const counts = { pending: 0, confirmed: 0, rejected: 0 };
  for (const row of rows) {
    if (row.status === "pending" || row.status === "confirmed" || row.status === "rejected") {
      counts[row.status] += 1;
    }
  }
  return counts;
}

export function computeMedianReviewLatencyHours(pairs: Array<{ createdAt: Date; reviewedAt: Date | null }>) {
  const hours = pairs
    .filter((row) => row.reviewedAt)
    .map((row) => (row.reviewedAt!.getTime() - row.createdAt.getTime()) / 3_600_000)
    .sort((a, b) => a - b);
  if (!hours.length) return null;
  const mid = Math.floor(hours.length / 2);
  const value = hours.length % 2 ? hours[mid] : (hours[mid - 1] + hours[mid]) / 2;
  return Number(value.toFixed(1));
}

export function computeSharesCreated(countValue: number) {
  return countValue;
}

async function runMetric<T>(label: string, fn: () => Promise<T>): Promise<MetricResult<T>> {
  try {
    return { ok: true, value: await fn() };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : `تعذر حساب ${label}` };
  }
}

export async function queryDailySignups(window: MetricWindow) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  const row = await db
    .select({ value: count() })
    .from(users)
    .where(and(gte(users.createdAt, window.from), lt(users.createdAt, window.to)));
  return Number(row[0]?.value ?? 0);
}

export async function queryActiveUsers(window: MetricWindow) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  const row = await db
    .select({ value: count() })
    .from(users)
    .where(and(gte(users.lastSignedIn, window.from), lt(users.lastSignedIn, window.to)));
  return Number(row[0]?.value ?? 0);
}

export async function queryActivationCount(window: MetricWindow) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  const focus = await db
    .select({ userId: focusSessions.userId, day: cairoDay(focusSessions.completedAt) })
    .from(focusSessions)
    .where(and(gte(focusSessions.completedAt, window.from), lt(focusSessions.completedAt, window.to)));
  const worship = await db
    .select({ userId: dailyWorship.userId, day: dailyWorship.dateKey })
    .from(dailyWorship)
    .where(and(gte(dailyWorship.createdAt, window.from), lt(dailyWorship.createdAt, window.to)));
  const byUser = new Map<number, { focusDays: string[]; worshipDays: string[] }>();
  for (const row of focus) {
    const current = byUser.get(row.userId) ?? { focusDays: [], worshipDays: [] };
    current.focusDays.push(String(row.day));
    byUser.set(row.userId, current);
  }
  for (const row of worship) {
    const current = byUser.get(row.userId) ?? { focusDays: [], worshipDays: [] };
    current.worshipDays.push(row.day);
    byUser.set(row.userId, current);
  }
  return computeActivationCount(
    Array.from(byUser.entries()).map(([userId, days]) => ({ userId, ...days }))
  );
}

export async function queryNorthStar(window: MetricWindow) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  const people = await db.select({ id: users.id, lastSignedIn: users.lastSignedIn }).from(users);
  const focus = await db.select({ userId: focusSessions.userId, day: cairoDay(focusSessions.completedAt) }).from(focusSessions);
  const worship = await db.select({ userId: dailyWorship.userId, day: dailyWorship.dateKey }).from(dailyWorship);
  const complete = new Map<number, Set<string>>();
  const focusDays = new Map<number, Set<string>>();
  for (const row of focus) {
    const set = focusDays.get(row.userId) ?? new Set<string>();
    set.add(String(row.day));
    focusDays.set(row.userId, set);
  }
  for (const row of worship) {
    const days = focusDays.get(row.userId);
    if (!days?.has(row.day)) continue;
    const set = complete.get(row.userId) ?? new Set<string>();
    set.add(row.day);
    complete.set(row.userId, set);
  }
  return computeNorthStar(
    people.map((person) => ({
      lastSignedIn: person.lastSignedIn,
      completeDays: Array.from(complete.get(person.id) ?? []),
    })),
    window
  );
}

export async function queryRoomAdoption(window: MetricWindow) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  const signups = await queryDailySignups(window);
  const joined = await db
    .select({ value: sql<number>`count(distinct ${studyRoomMembers.userId})` })
    .from(studyRoomMembers)
    .where(and(gte(studyRoomMembers.joinedAt, window.from), lt(studyRoomMembers.joinedAt, window.to)));
  return computeRoomAdoption({ signups, joinedRoom: Number(joined[0]?.value ?? 0) });
}

export async function queryRepeatRoomRate() {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  const rows = await db
    .select({ userId: studyRoomMembers.userId, rooms: sql<number>`count(distinct ${studyRoomMembers.roomId})` })
    .from(studyRoomMembers)
    .groupBy(studyRoomMembers.userId);
  return computeRepeatRoomRate(rows.map((row) => Number(row.rooms)));
}

export async function queryOrdersByStatus(window: MetricWindow) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  const rows = await db
    .select({ status: subscriptionOrders.status })
    .from(subscriptionOrders)
    .where(and(gte(subscriptionOrders.createdAt, window.from), lt(subscriptionOrders.createdAt, window.to)));
  return computeOrdersByStatus(rows);
}

export async function queryMedianReviewLatencyHours(window: MetricWindow) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  const rows = await db
    .select({ createdAt: subscriptionOrders.createdAt, reviewedAt: subscriptionOrders.reviewedAt })
    .from(subscriptionOrders)
    .where(and(gte(subscriptionOrders.createdAt, window.from), lt(subscriptionOrders.createdAt, window.to)));
  return computeMedianReviewLatencyHours(rows);
}

export async function querySharesCreated(window: MetricWindow) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  const row = await db
    .select({ value: count() })
    .from(achievementShares)
    .where(and(gte(achievementShares.createdAt, window.from), lt(achievementShares.createdAt, window.to)));
  return computeSharesCreated(Number(row[0]?.value ?? 0));
}

export async function queryFunnelActuals(window: MetricWindow) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  const pricing = await db
    .select({ value: count() })
    .from(cmsPageViews)
    .where(and(eq(cmsPageViews.path, "/pricing"), gte(cmsPageViews.createdAt, window.from), lt(cmsPageViews.createdAt, window.to)));
  const orders = await queryOrdersByStatus(window);
  const attributed = await db
    .select({ value: count() })
    .from(users)
    .where(and(gte(users.createdAt, window.from), lt(users.createdAt, window.to), isNotNull(users.referredByShareToken)));
  const stillActive = await db
    .select({ value: count() })
    .from(userAccessGrants)
    .where(
      and(
        eq(userAccessGrants.isRevoked, false),
        gte(userAccessGrants.startsAt, window.from),
        lt(userAccessGrants.startsAt, window.to),
        sql`${userAccessGrants.expiresAt} > ${userAccessGrants.startsAt} + interval '60 days'`
      )
    );
  return {
    pricing_opens: Number(pricing[0]?.value ?? 0),
    transfer_step: orders.pending + orders.confirmed + orders.rejected,
    admin_queue: orders.pending,
    confirmed: orders.confirmed,
    renew_day_60: Number(stillActive[0]?.value ?? 0),
    attributed_shares: Number(attributed[0]?.value ?? 0),
  } as const;
}

export async function loadOperatorMetrics(input?: { days?: number; now?: Date }) {
  const days = input?.days ?? 30;
  const now = input?.now ?? new Date();
  const window = lastDaysWindow(days, now);
  const week = cairoWeekWindow(now);
  const month = lastDaysWindow(30, now);

  const [
    dailySignups,
    weeklyActive,
    monthlyActive,
    activation,
    northStar,
    roomAdoption,
    repeatRoom,
    orders,
    reviewLatency,
    shares,
    funnel,
  ] = await Promise.all([
    runMetric("التسجيل اليومي", () => queryDailySignups(window)),
    runMetric("النشطون أسبوعيًا", () => queryActiveUsers(week)),
    runMetric("النشطون شهريًا", () => queryActiveUsers(month)),
    runMetric("التفعيل", () => queryActivationCount(window)),
    runMetric("النجم القطبي", () => queryNorthStar(week)),
    runMetric("تبنّي الغرف", () => queryRoomAdoption(window)),
    runMetric("تكرار الغرفة", () => queryRepeatRoomRate()),
    runMetric("الطلبات", () => queryOrdersByStatus(window)),
    runMetric("زمن المراجعة", () => queryMedianReviewLatencyHours(window)),
    runMetric("المشاركات", () => querySharesCreated(window)),
    runMetric("القمع", () => queryFunnelActuals(window)),
  ]);

  const funnelRows = FUNNEL_TARGETS.map((stage) => {
    if (!funnel.ok) {
      return { ...stage, actual: null as number | null, variance: null as number | null, unavailable: true };
    }
    const actual = funnel.value[stage.id];
    return { ...stage, actual, variance: actual - stage.target, unavailable: false };
  });

  return {
    window,
    week,
    reviewLatencyTargetHours: REVIEW_LATENCY_TARGET_HOURS,
    dailySignups,
    weeklyActive,
    monthlyActive,
    activation,
    northStar,
    roomAdoption,
    repeatRoom,
    orders,
    reviewLatency,
    shares,
    funnel: funnel.ok ? { ok: true as const, value: funnelRows } : { ok: false as const, error: funnel.error, value: funnelRows },
  };
}
