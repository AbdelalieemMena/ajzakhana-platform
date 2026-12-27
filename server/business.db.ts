import { createHash, randomBytes } from "node:crypto";
import { and, count, desc, eq, gt, gte, ilike, inArray, isNull, lte, or, sql } from "drizzle-orm";
import {
  academicProfiles,
  businessAuditLogs,
  businessDiscounts,
  businessPaymentMethods,
  businessPlans,
  organizationMembers,
  organizations,
  passwordResetTokens,
  subscriptionOrders,
  userAccessGrants,
  users,
} from "../drizzle/schema.js";
import { PASSWORD_RESET_TTL_MS } from "../shared/authHelpers.js";
import { appUrl } from "./telegram/api.js";
import { getDb } from "./db.js";
import { isRootAdmin } from "../shared/rootAdmin.js";
import { buildSupportContact, DEFAULT_SUPPORT_CONTACT } from "../shared/support.js";
import type { AlertItem } from "../shared/alerts.js";
import {
  applyDiscountAmount,
  applyLaunchPricing,
  assertOrderReviewable,
  canAddOrganizationSeat,
  canUseStudyRooms,
  CURRENT_USERS_NOTICE_EMAIL,
  describeRoomEntryRefusal,
  ROOM_ACCESS_CHECK_FAILED_LABEL,
  DEFAULT_SAAS_PLANS,
  grantWindowFromDuration,
  isDiscountWindowOpen,
  isRoomsGracePeriod,
  ORG_SEAT_LIMIT,
} from "./saas.js";

export { ownerAdminEmail, isRootAdmin } from "../shared/rootAdmin.js";

// FR-SUB-04: the account numbers themselves are never written here. These are
// empty placeholder rows so the admin panel has a row to fill for each
// provider; the confirmed numbers arrive as seed data
// (drizzle/0002_seed_payment_identifiers.sql) and are edited from /admin
// afterwards. A placeholder is disabled and has no number, so it can never
// reach a student.
export const PAYMENT_METHOD_DEFAULTS = [
  {
    provider: "instapay" as const,
    displayName: "InstaPay",
    accountNumber: "",
    isEnabled: false,
    notes: "حوّل المبلغ ثم أرسل رقم العملية من داخل أجزخانة.",
  },
  {
    provider: "vodafone_cash" as const,
    displayName: "Vodafone Cash",
    accountNumber: "",
    isEnabled: false,
    notes: "حوّل المبلغ ثم أرسل رقم العملية من داخل أجزخانة.",
  },
];

// The support contact lives in the same table under its own kind, so there is
// one admin screen and one write path. It is seeded with the number already in
// use (drizzle/0003_add_support_contact.sql).
export const SUPPORT_CONTACT_PROVIDER = "support_contact" as const;

export type PaymentProvider = "instapay" | "vodafone_cash";

export const CONTACT_METHOD_DEFAULTS = [
  {
    provider: SUPPORT_CONTACT_PROVIDER,
    displayName: "رقم الدعم والواتساب",
    accountNumber: "",
    isEnabled: false,
    notes: "الرقم الدولي بصيغة واتساب، بلا علامة +.",
  },
];

export function paymentMethodKind(provider: string) {
  return provider === SUPPORT_CONTACT_PROVIDER ? ("contact" as const) : ("payment" as const);
}

export function isPaymentMethodPublishable(method: { provider?: string; accountNumber: string | null; isEnabled: boolean }) {
  // A contact number is never somewhere to transfer money to.
  if (method.provider && paymentMethodKind(method.provider) !== "payment") return false;
  return method.isEnabled && Boolean(method.accountNumber?.trim());
}

// Never throws: the contact route is what AC-01 offers when something else has
// already broken, so it falls back to the built-in number rather than failing.
export async function resolveSupportContact() {
  try {
    const db = await getDb();
    if (!db) return DEFAULT_SUPPORT_CONTACT;
    const row = (await db.select().from(businessPaymentMethods).where(eq(businessPaymentMethods.provider, SUPPORT_CONTACT_PROVIDER)).limit(1))[0];
    if (!row || !row.isEnabled || !row.accountNumber?.trim()) return DEFAULT_SUPPORT_CONTACT;
    return buildSupportContact({ phone: row.accountNumber });
  } catch {
    return DEFAULT_SUPPORT_CONTACT;
  }
}

export function isAccessGrantActive(grant: { startsAt: Date; expiresAt: Date; isRevoked: boolean }, now = new Date()) {
  return !grant.isRevoked && grant.startsAt <= now && grant.expiresAt > now;
}

// Exported so surfaces outside this module (support tickets) land in the same
// audit trail rather than starting a second one.
export async function recordAdminAudit(input: {
  actorUserId: number;
  action: string;
  targetType: string;
  targetId?: number | null;
  metadata?: Record<string, unknown>;
}) {
  return writeAudit(input);
}

async function writeAudit(input: {
  actorUserId: number;
  action: string;
  targetType: string;
  targetId?: number | null;
  metadata?: Record<string, unknown>;
}, tx?: any) {
  const executor = tx ?? await getDb();
  if (!executor) throw new Error("Database unavailable");
  await executor.insert(businessAuditLogs).values({
    actorUserId: input.actorUserId,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId ?? null,
    metadata: input.metadata ? JSON.stringify(input.metadata) : null,
  });
}

export async function getUnifiedBusinessOverview() {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const [userRows, planRows, discountRows, grantRows, paymentRows, auditRows, orderRows] = await Promise.all([
    db.select({ id: users.id, openId: users.openId, name: users.name, email: users.email, role: users.role, createdAt: users.createdAt, lastSignedIn: users.lastSignedIn }).from(users).orderBy(desc(users.lastSignedIn)).limit(100),
    db.select().from(businessPlans).orderBy(desc(businessPlans.updatedAt)),
    db.select().from(businessDiscounts).orderBy(desc(businessDiscounts.updatedAt)),
    db.select().from(userAccessGrants).orderBy(desc(userAccessGrants.createdAt)).limit(200),
    db.select().from(businessPaymentMethods).orderBy(businessPaymentMethods.id),
    db.select().from(businessAuditLogs).orderBy(desc(businessAuditLogs.createdAt)).limit(20),
    db.select().from(subscriptionOrders).orderBy(desc(subscriptionOrders.createdAt)).limit(100),
  ]);

  const [userCountRows, activeUserCountRows, weeklyActiveRows, universityWeeklyRows, universityReturnRows, activeGrantCountRows, pendingOrderCountRows] = await Promise.all([
    db.select({ value: count() }).from(users),
    db.select({ value: count() }).from(users).where(gte(users.lastSignedIn, thirtyDaysAgo)),
    db.select({ value: count() }).from(users).where(gte(users.lastSignedIn, sevenDaysAgo)),
    db.select({ value: count() }).from(users).innerJoin(academicProfiles, eq(academicProfiles.userId, users.id)).where(gte(users.lastSignedIn, sevenDaysAgo)),
    db.select({ value: count() }).from(users).innerJoin(academicProfiles, eq(academicProfiles.userId, users.id)).where(and(gte(users.lastSignedIn, sevenDaysAgo), lte(users.createdAt, sevenDaysAgo))),
    db.select({ value: count() }).from(userAccessGrants).where(and(eq(userAccessGrants.isRevoked, false), lte(userAccessGrants.startsAt, now), gt(userAccessGrants.expiresAt, now))),
    db.select({ value: count() }).from(subscriptionOrders).where(eq(subscriptionOrders.status, "pending")),
  ]);
  const plansById = new Map(planRows.map((plan) => [plan.id, plan]));
  const accessByUserId = new Map<number, typeof grantRows[number]>();
  // An active grant always wins; the later expiry only breaks ties between two
  // grants in the same state. Otherwise a revoked grant that ran longer hid the
  // one actually in force and the admin saw a paying user as cut off.
  for (const grant of grantRows) {
    const current = accessByUserId.get(grant.userId);
    const grantActive = isAccessGrantActive(grant, now);
    const currentActive = current ? isAccessGrantActive(current, now) : false;
    if (!current || (grantActive && !currentActive) || (grantActive === currentActive && grant.expiresAt > current.expiresAt)) accessByUserId.set(grant.userId, grant);
  }

  // The user list is the 100 most recent sign-ins; an order can belong to
  // someone older than that, and used to show with no buyer at all.
  const orderUsersById = new Map(userRows.map((user) => [user.id, user]));
  const missingOrderUserIds = Array.from(new Set(orderRows.map((order) => order.userId).filter((id) => !orderUsersById.has(id))));
  if (missingOrderUserIds.length) {
    const extra = await db.select({ id: users.id, openId: users.openId, name: users.name, email: users.email, role: users.role, createdAt: users.createdAt, lastSignedIn: users.lastSignedIn }).from(users).where(inArray(users.id, missingOrderUserIds));
    for (const user of extra) orderUsersById.set(user.id, user);
  }

  const userSummaries = userRows.map((user) => {
    const grant = accessByUserId.get(user.id);
    return {
      ...user,
      access: grant ? { ...grant, plan: grant.planId ? plansById.get(grant.planId) ?? null : null, active: isAccessGrantActive(grant, now) } : null,
    };
  });
  const activeGrants = grantRows.filter((grant) => isAccessGrantActive(grant, now));
  // The admin sees every configured identifier, including the ones still empty
  // or switched off (FR-ADM-05) — but never a number invented by the code.
  const payments = [...PAYMENT_METHOD_DEFAULTS, ...CONTACT_METHOD_DEFAULTS].map((placeholder) => {
    const stored = paymentRows.find((row) => row.provider === placeholder.provider);
    return stored ?? { ...placeholder, id: null as number | null, kind: paymentMethodKind(placeholder.provider) };
  });

  return {
    metrics: {
      totalUsers: Number(userCountRows[0]?.value ?? 0),
      activeUsers7d: Number(weeklyActiveRows[0]?.value ?? 0),
      activeUsers30d: Number(activeUserCountRows[0]?.value ?? 0),
      universityWeeklyActive: Number(universityWeeklyRows[0]?.value ?? 0),
      universityWeeklyReturning: Number(universityReturnRows[0]?.value ?? 0),
      activeAccess: Number(activeGrantCountRows[0]?.value ?? activeGrants.length),
      configuredPlans: planRows.filter((plan) => plan.isActive).length,
      activeDiscounts: discountRows.filter((discount) => discount.isActive && discount.startsAt <= now && discount.endsAt > now).length,
      pendingOrders: Number(pendingOrderCountRows[0]?.value ?? 0),
    },
    users: userSummaries,
    plans: planRows,
    discounts: discountRows,
    orders: orderRows.map((order) => ({
      ...order,
      plan: plansById.get(order.planId) ?? null,
      user: orderUsersById.get(order.userId) ?? null,
    })),
    paymentMethods: payments,
    audit: auditRows,
  };
}

export async function listBusinessUsers(search?: string, limit = 50) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const normalized = search?.trim();
  const condition = normalized
    ? or(ilike(users.name, `%${normalized}%`), ilike(users.email, `%${normalized}%`), ilike(users.openId, `%${normalized}%`))
    : undefined;
  const userRows = await db.select({ id: users.id, name: users.name, email: users.email, openId: users.openId, role: users.role, createdAt: users.createdAt, lastSignedIn: users.lastSignedIn }).from(users).where(condition).orderBy(desc(users.lastSignedIn)).limit(limit);
  const grantRows = userRows.length
    ? await db.select().from(userAccessGrants).where(or(...userRows.map((user) => eq(userAccessGrants.userId, user.id)))).orderBy(desc(userAccessGrants.expiresAt))
    : [];
  const planRows = await db.select().from(businessPlans);
  const plansById = new Map(planRows.map((plan) => [plan.id, plan]));
  const now = new Date();
  return userRows.map((user) => {
    const grants = grantRows.filter((grant) => grant.userId === user.id);
    const grant = grants.find((item) => isAccessGrantActive(item, now)) ?? grants[0] ?? null;
    return { ...user, access: grant ? { ...grant, active: isAccessGrantActive(grant, now), plan: grant.planId ? plansById.get(grant.planId) ?? null : null } : null };
  });
}

export async function saveBusinessPlan(input: {
  actorUserId: number;
  id?: number;
  slug: string;
  name: string;
  description?: string | null;
  priceCents: number;
  durationDays: number;
  isActive: boolean;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  let id = input.id;
  await db.transaction(async (tx) => {
    if (input.id) {
      await tx.update(businessPlans).set({ slug: input.slug, name: input.name, description: input.description ?? null, priceCents: input.priceCents, durationDays: input.durationDays, isActive: input.isActive }).where(eq(businessPlans.id, input.id));
    } else {
      const result = await tx.insert(businessPlans).values({ slug: input.slug, name: input.name, description: input.description ?? null, priceCents: input.priceCents, durationDays: input.durationDays, isActive: input.isActive }).returning({ id: businessPlans.id });
      id = result[0].id;
    }
    await writeAudit({ actorUserId: input.actorUserId, action: input.id ? "update_plan" : "create_plan", targetType: "business_plan", targetId: id, metadata: { slug: input.slug, priceCents: input.priceCents, durationDays: input.durationDays, isActive: input.isActive } }, tx);
  });
  return (await db.select().from(businessPlans).where(eq(businessPlans.id, id!)).limit(1))[0];
}

export async function saveAccessGrant(input: {
  actorUserId: number;
  userId: number;
  planId?: number | null;
  startsAt: Date;
  expiresAt: Date;
  note?: string | null;
  source?: "paid" | "grant" | "org";
  organizationId?: number | null;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.transaction(async (tx) => {
    const target = (await tx.select({ id: users.id }).from(users).where(eq(users.id, input.userId)).limit(1))[0];
    if (!target) throw new Error("User not found");
    if (input.planId) {
      const plan = (await tx.select({ id: businessPlans.id }).from(businessPlans).where(eq(businessPlans.id, input.planId)).limit(1))[0];
      if (!plan) throw new Error("Plan not found");
    }
    const result = await tx.insert(userAccessGrants).values({
      userId: input.userId,
      planId: input.planId ?? null,
      organizationId: input.organizationId ?? null,
      source: input.source ?? "grant",
      startsAt: input.startsAt,
      expiresAt: input.expiresAt,
      note: input.note ?? null,
      createdBy: input.actorUserId,
    }).returning({ id: userAccessGrants.id });
    await writeAudit({ actorUserId: input.actorUserId, action: input.source === "grant" ? "grant_scholarship" : "grant_access", targetType: "user_access_grant", targetId: result[0].id, metadata: { userId: input.userId, planId: input.planId ?? null, source: input.source ?? "grant", startsAt: input.startsAt.toISOString(), expiresAt: input.expiresAt.toISOString(), note: input.note ?? null } }, tx);
  });
  return { success: true } as const;
}

export async function revokeAccessGrant(actorUserId: number, grantId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const grant = (await db.select().from(userAccessGrants).where(eq(userAccessGrants.id, grantId)).limit(1))[0];
  if (!grant) throw new Error("Access grant not found");
  await db.transaction(async (tx) => {
    await tx.update(userAccessGrants).set({ isRevoked: true }).where(eq(userAccessGrants.id, grantId));
    await writeAudit({ actorUserId, action: "revoke_access", targetType: "user_access_grant", targetId: grantId, metadata: { userId: grant.userId } }, tx);
  });
  return { success: true } as const;
}

export async function saveBusinessDiscount(input: {
  actorUserId: number;
  id?: number;
  code: string;
  name: string;
  discountType: "percent" | "fixed";
  value: number;
  startsAt: Date;
  endsAt: Date;
  isActive: boolean;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  let id = input.id;
  await db.transaction(async (tx) => {
    if (input.id) {
      await tx.update(businessDiscounts).set({ code: input.code, name: input.name, discountType: input.discountType, value: input.value, startsAt: input.startsAt, endsAt: input.endsAt, isActive: input.isActive }).where(eq(businessDiscounts.id, input.id));
    } else {
      const result = await tx.insert(businessDiscounts).values({ code: input.code, name: input.name, discountType: input.discountType, value: input.value, startsAt: input.startsAt, endsAt: input.endsAt, isActive: input.isActive, createdBy: input.actorUserId }).returning({ id: businessDiscounts.id });
      id = result[0].id;
    }
    await writeAudit({ actorUserId: input.actorUserId, action: input.id ? "update_discount" : "create_discount", targetType: "business_discount", targetId: id, metadata: { code: input.code, discountType: input.discountType, value: input.value, startsAt: input.startsAt.toISOString(), endsAt: input.endsAt.toISOString(), isActive: input.isActive } }, tx);
  });
  return (await db.select().from(businessDiscounts).where(eq(businessDiscounts.id, id!)).limit(1))[0];
}

export async function setAdminRole(input: { actorUserId: number; targetUserId: number; makeAdmin: boolean }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.transaction(async (tx) => {
    const target = (await tx.select({ id: users.id, email: users.email, role: users.role }).from(users).where(eq(users.id, input.targetUserId)).limit(1))[0];
    if (!target) throw new Error("User not found");
    if (isRootAdmin(target) && !input.makeAdmin) throw new Error("Root admin cannot be demoted");
    await tx.update(users).set({ role: input.makeAdmin ? "admin" : "user" }).where(eq(users.id, input.targetUserId));
    await writeAudit({ actorUserId: input.actorUserId, action: input.makeAdmin ? "promote_admin" : "revoke_admin", targetType: "user", targetId: target.id, metadata: { email: target.email, role: input.makeAdmin ? "admin" : "user" } }, tx);
  });
  return { success: true } as const;
}

/**
 * Generates a single-use, 15-minute password reset link for a user who cannot
 * receive one over Telegram (zero SMTP cost under NFR-CST-01). Only the
 * SHA-256 hash is persisted, never the raw token, and the audit log records
 * who issued it without ever storing the link itself.
 */
export async function issueOperatorPasswordResetLink(input: {
  actorUserId: number;
  actorEmail?: string | null;
  targetUserId: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const rawToken = randomBytes(24).toString("base64url");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TTL_MS);

  const target = await db.transaction(async (tx) => {
    const row = (
      await tx
        .select({ id: users.id, name: users.name, email: users.email })
        .from(users)
        .where(eq(users.id, input.targetUserId))
        .limit(1)
    )[0];
    if (!row) throw new Error("المستخدم غير موجود");
    // Defense against privilege escalation: a delegated admin must never mint
    // a reset link for a root owner account.
    if (isRootAdmin(row) && !isRootAdmin({ email: input.actorEmail })) {
      throw new Error("لا يمكن إصدار رابط استرجاع لمالك أجزخانة إلا من المالك نفسه");
    }

    await tx
      .update(passwordResetTokens)
      .set({ usedAt: now })
      .where(and(eq(passwordResetTokens.userId, row.id), isNull(passwordResetTokens.usedAt)));

    await tx.insert(passwordResetTokens).values({
      userId: row.id,
      tokenHash,
      expiresAt,
    });

    await writeAudit(
      {
        actorUserId: input.actorUserId,
        action: "issue_password_reset",
        targetType: "user",
        targetId: row.id,
        metadata: { email: row.email, expiresAt: expiresAt.toISOString() },
      },
      tx
    );

    return row;
  });

  return {
    resetUrl: `${appUrl()}/login?reset=${encodeURIComponent(rawToken)}`,
    expiresAt,
    user: target,
  };
}

export async function getUserAccessStatus(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const now = new Date();
  const rows = await db.select({ grant: userAccessGrants, plan: businessPlans }).from(userAccessGrants).leftJoin(businessPlans, eq(userAccessGrants.planId, businessPlans.id)).where(and(eq(userAccessGrants.userId, userId), eq(userAccessGrants.isRevoked, false), lte(userAccessGrants.startsAt, now), gt(userAccessGrants.expiresAt, now))).orderBy(desc(userAccessGrants.expiresAt));
  return rows[0] ? { ...rows[0].grant, plan: rows[0].plan } : null;
}

// The seed only ever adds missing rows, and plans and payment methods are never
// deleted, so once it has succeeded in this process there is nothing left for
// it to do. It used to run seven SELECTs on every catalog request. A failure
// clears the memo so the next request tries again.
let defaultSaasSeed: Promise<void> | null = null;

export function ensureDefaultSaasPlans() {
  if (!defaultSaasSeed) {
    defaultSaasSeed = seedDefaultSaasPlans().catch((error) => {
      defaultSaasSeed = null;
      throw error;
    });
  }
  return defaultSaasSeed;
}

async function seedDefaultSaasPlans() {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  for (const plan of DEFAULT_SAAS_PLANS) {
    const existing = (await db.select({ id: businessPlans.id }).from(businessPlans).where(eq(businessPlans.slug, plan.slug)).limit(1))[0];
    if (existing) continue;
    await db.insert(businessPlans).values({
      slug: plan.slug,
      name: plan.name,
      description: plan.description,
      priceCents: plan.priceCents,
      durationDays: plan.durationDays,
      kind: plan.kind,
      seatLimit: plan.seatLimit,
      isActive: true,
    });
  }
  for (const method of [...PAYMENT_METHOD_DEFAULTS, ...CONTACT_METHOD_DEFAULTS]) {
    const existing = (await db.select({ id: businessPaymentMethods.id }).from(businessPaymentMethods).where(eq(businessPaymentMethods.provider, method.provider)).limit(1))[0];
    if (existing) continue;
    await db.insert(businessPaymentMethods).values(method);
  }
}

const ROOMS_PAID_STARTS_AT_ISO = "2026-11-01T00:00:00+02:00";

export async function saveBusinessPaymentMethod(input: {
  actorUserId: number;
  provider: "instapay" | "vodafone_cash" | "support_contact";
  displayName: string;
  accountNumber: string;
  isEnabled: boolean;
  notes?: string | null;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  if (input.isEnabled && !input.accountNumber.trim()) {
    throw new Error("لا يمكن تفعيل وسيلة تحويل بلا رقم حساب.");
  }
  const values = {
    provider: input.provider,
    kind: paymentMethodKind(input.provider),
    displayName: input.displayName,
    accountNumber: input.accountNumber.trim(),
    isEnabled: input.isEnabled,
    notes: input.notes ?? null,
    updatedBy: input.actorUserId,
  };
  await db.transaction(async (tx) => {
    const existing = (await tx.select({ id: businessPaymentMethods.id }).from(businessPaymentMethods).where(eq(businessPaymentMethods.provider, input.provider)).limit(1))[0];
    if (existing) {
      await tx.update(businessPaymentMethods).set(values).where(eq(businessPaymentMethods.id, existing.id));
    } else {
      await tx.insert(businessPaymentMethods).values(values);
    }
    // The number itself stays out of the audit metadata; the log records that
    // it changed and who changed it.
    await writeAudit({
      actorUserId: input.actorUserId,
      action: existing ? "update_payment_method" : "create_payment_method",
      targetType: "business_payment_method",
      targetId: existing?.id ?? null,
      metadata: { provider: input.provider, isEnabled: input.isEnabled, hasAccountNumber: Boolean(values.accountNumber) },
    }, tx);
  });
  return (await db.select().from(businessPaymentMethods).where(eq(businessPaymentMethods.provider, input.provider)).limit(1))[0];
}

export async function getPublicBillingCatalog() {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await ensureDefaultSaasPlans();
  const now = new Date();
  const [planRows, discountRows, paymentRows] = await Promise.all([
    db.select().from(businessPlans).where(eq(businessPlans.isActive, true)),
    db.select().from(businessDiscounts),
    db.select().from(businessPaymentMethods),
  ]);
  // FR-SUB-04: students only ever see an identifier an admin configured. There
  // is no code-side fallback to fall back to.
  // Narrowed on purpose: the filter guarantees these are transfer targets, and
  // the public contract should say so rather than leave "support_contact" in
  // the type of something a student can pay to.
  const payments = paymentRows
    .filter(isPaymentMethodPublishable)
    .map((row) => ({ ...row, provider: row.provider as PaymentProvider }));
  const supportRow = paymentRows.find((row) => row.provider === SUPPORT_CONTACT_PROVIDER);
  const supportContact = supportRow?.isEnabled && supportRow.accountNumber?.trim()
    ? buildSupportContact({ phone: supportRow.accountNumber })
    : DEFAULT_SUPPORT_CONTACT;
  const activeDiscounts = discountRows.filter((discount) => isDiscountWindowOpen(discount, now));
  const ordered = DEFAULT_SAAS_PLANS.map((seed) => planRows.find((row) => row.slug === seed.slug)).filter((row): row is NonNullable<typeof row> => Boolean(row));
  return {
    plans: ordered.length ? ordered : planRows,
    paymentMethods: payments,
    supportContact,
    discounts: activeDiscounts.map((discount) => ({ code: discount.code, name: discount.name, discountType: discount.discountType, value: discount.value })),
    graceUntil: ROOMS_PAID_STARTS_AT_ISO,
    roomsStillOpen: isRoomsGracePeriod(now),
  };
}

export async function previewCheckoutAmount(planId: number, discountCode?: string, userEmail?: string | null) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const plan = (await db.select().from(businessPlans).where(and(eq(businessPlans.id, planId), eq(businessPlans.isActive, true))).limit(1))[0];
  if (!plan) throw new Error("Plan not found");
  let discount = null as typeof businessDiscounts.$inferSelect | null;
  if (discountCode) {
    discount = (await db.select().from(businessDiscounts).where(eq(businessDiscounts.code, discountCode)).limit(1))[0] ?? null;
  }
  const catalogAmount = applyDiscountAmount(plan.priceCents, discount);
  const amountCents = applyLaunchPricing({ priceCents: catalogAmount, email: userEmail });
  return { plan, discount: discount && isDiscountWindowOpen(discount) ? discount : null, amountCents };
}

export async function submitSubscriptionOrder(input: {
  userId: number;
  planId: number;
  provider: "instapay" | "vodafone_cash";
  transferReference: string;
  discountCode?: string;
  userEmail?: string | null;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const catalog = await getPublicBillingCatalog();
  const method = catalog.paymentMethods.find((item) => item.provider === input.provider);
  if (!method) throw new Error("Payment method is not enabled");
  const reference = input.transferReference.trim();
  // Check-then-insert used to race: a double-tap made two pending orders, and
  // two accounts could each claim the same transfer. Transaction-scoped
  // advisory locks — one per buyer, one per reference, always in that order so
  // two submissions cannot deadlock — make the second submission wait for the
  // first and then see its row. They release on commit or rollback.
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('subscription_orders:user'), ${input.userId}::int)`);
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('subscription_orders:reference'), hashtext(${reference}))`);
    const pending = (await tx.select({ id: subscriptionOrders.id }).from(subscriptionOrders).where(and(eq(subscriptionOrders.userId, input.userId), eq(subscriptionOrders.status, "pending"))).limit(1))[0];
    if (pending) throw new Error("لديك طلب قيد المراجعة. انتظر التأكيد أو راسل الدعم.");
    const reusedReference = (await tx.select({ id: subscriptionOrders.id }).from(subscriptionOrders).where(eq(subscriptionOrders.transferReference, reference)).limit(1))[0];
    if (reusedReference) throw new Error("رقم التحويل مستخدم من قبل.");
    const preview = await previewCheckoutAmount(input.planId, input.discountCode, input.userEmail);
    const inserted = await tx.insert(subscriptionOrders).values({
      userId: input.userId,
      planId: preview.plan.id,
      discountId: preview.discount?.id ?? null,
      provider: input.provider,
      status: "pending",
      amountCents: preview.amountCents,
      currency: preview.plan.currency,
      transferReference: input.transferReference,
    }).returning({ id: subscriptionOrders.id });
    return { id: inserted[0].id, amountCents: preview.amountCents, plan: preview.plan };
  });
}

export async function listMySubscriptionOrders(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const orders = await db.select().from(subscriptionOrders).where(eq(subscriptionOrders.userId, userId)).orderBy(desc(subscriptionOrders.createdAt)).limit(20);
  const planRows = await db.select().from(businessPlans);
  const plansById = new Map(planRows.map((plan) => [plan.id, plan]));
  return orders.map((order) => ({ ...order, plan: plansById.get(order.planId) ?? null }));
}

async function ensureOwnedOrganization(tx: any, ownerUserId: number, ownerName: string | null) {
  const existing = (await tx.select().from(organizations).where(eq(organizations.ownerUserId, ownerUserId)).limit(1))[0];
  if (existing) return existing;
  const inserted = await tx.insert(organizations).values({
    name: ownerName ? `دائرة ${ownerName}` : "دائرة المذاكرة",
    ownerUserId,
  }).returning({ id: organizations.id });
  const organizationId = inserted[0].id;
  await tx.insert(organizationMembers).values({ organizationId, userId: ownerUserId, role: "owner" });
  return (await tx.select().from(organizations).where(eq(organizations.id, organizationId)).limit(1))[0];
}

export async function reviewSubscriptionOrder(input: {
  actorUserId: number;
  id: number;
  decision: "confirmed" | "rejected";
  note?: string | null;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.transaction(async (tx) => {
    const order = (await tx.select().from(subscriptionOrders).where(eq(subscriptionOrders.id, input.id)).limit(1))[0];
    if (!order) throw new Error("Order not found");
    assertOrderReviewable(order.status);
    const claimed = await tx.update(subscriptionOrders).set({
      status: input.decision,
      note: input.note ?? order.note,
      reviewedBy: input.actorUserId,
      reviewedAt: new Date(),
    }).where(and(eq(subscriptionOrders.id, input.id), eq(subscriptionOrders.status, "pending"))).returning({ id: subscriptionOrders.id });
    if (claimed.length !== 1) throw new Error("Order already reviewed");
    if (input.decision === "confirmed") {
      const plan = (await tx.select().from(businessPlans).where(eq(businessPlans.id, order.planId)).limit(1))[0];
      if (!plan) throw new Error("Plan not found");
      const buyer = (await tx.select({ id: users.id, name: users.name }).from(users).where(eq(users.id, order.userId)).limit(1))[0];
      let organizationId: number | null = null;
      let source: "paid" | "org" = "paid";
      if (plan.kind === "organization") {
        const org = await ensureOwnedOrganization(tx, order.userId, buyer?.name ?? null);
        organizationId = org.id;
        source = "org";
      }
      // A renewal bought before the current access runs out starts where that
      // access ends, not today — otherwise the days already paid for are lost.
      // "Current access" is what this purchase would extend: the buyer's own
      // grants for an individual plan, the organization's for an organization
      // plan. A grant already queued for the future counts too, so two early
      // renewals stack instead of overlapping.
      const now = new Date();
      const latest = (await tx.select({ expiresAt: userAccessGrants.expiresAt }).from(userAccessGrants).where(and(
        organizationId === null
          ? and(eq(userAccessGrants.userId, order.userId), isNull(userAccessGrants.organizationId))
          : eq(userAccessGrants.organizationId, organizationId),
        eq(userAccessGrants.isRevoked, false),
        gt(userAccessGrants.expiresAt, now),
      )).orderBy(desc(userAccessGrants.expiresAt)).limit(1))[0];
      const window = grantWindowFromDuration(plan.durationDays, now, latest?.expiresAt ?? null);
      await tx.insert(userAccessGrants).values({
        userId: order.userId,
        planId: plan.id,
        organizationId,
        source,
        startsAt: window.startsAt,
        expiresAt: window.expiresAt,
        note: "تفعيل بعد تأكيد التحويل",
        createdBy: input.actorUserId,
      });
    }
    await writeAudit({ actorUserId: input.actorUserId, action: input.decision === "confirmed" ? "confirm_order" : "reject_order", targetType: "subscription_order", targetId: input.id, metadata: { userId: order.userId, decision: input.decision, note: input.note ?? null } }, tx);
  });
  return { success: true } as const;
}

export type RoomAccessSnapshot = {
  allowed: boolean;
  reason: "admin" | "grace" | "entitlement" | "paywall" | "check_failed";
  grace: boolean;
  expiresAt: Date | null;
  source: string | null;
  label: string;
  message: string | null;
  actionHref: string | null;
  actionLabel: string | null;
};

// The plans page is only a usable destination when there is something for it to
// show. Without that we would be pointing a refused user at a dead link.
async function isPricingPageServable() {
  try {
    const db = await getDb();
    if (!db) return false;
    const rows = await db.select({ id: businessPlans.id }).from(businessPlans).where(eq(businessPlans.isActive, true)).limit(1);
    return rows.length > 0;
  } catch {
    return false;
  }
}

export async function getRoomAccessSnapshot(userId: number, role: string): Promise<RoomAccessSnapshot> {
  const now = new Date();
  const grace = isRoomsGracePeriod(now);
  if (role === "admin") {
    return { allowed: true, reason: "admin", grace, expiresAt: null, source: null, label: "وصول إداري", message: null, actionHref: null, actionLabel: null };
  }
  let entitlement: Awaited<ReturnType<typeof resolveActiveEntitlement>> = null;
  try {
    entitlement = await resolveActiveEntitlement(userId, now);
  } catch {
    // Fail closed, but say the check broke rather than blaming the user's
    // payment status for our own outage.
    if (!grace) {
      const refusal = describeRoomEntryRefusal({ reason: "check_failed", supportHref: (await resolveSupportContact()).whatsappUrl });
      return { allowed: false, reason: "check_failed", grace, expiresAt: null, source: null, label: ROOM_ACCESS_CHECK_FAILED_LABEL, message: refusal.message, actionHref: refusal.actionHref, actionLabel: refusal.actionLabel };
    }
  }
  const allowed = canUseStudyRooms({ isAdmin: false, hasActiveEntitlement: Boolean(entitlement), now });
  let label = "الغرف مفتوحة حتى 1 نوفمبر";
  if (!grace && !allowed) label = "تحتاج اشتراك غرف أو منحة أجزخانة";
  if (entitlement?.source === "grant") label = "وصول الغرف: منحة أجزخانة";
  if (entitlement?.source === "paid") label = "اشتراك فردي ساري";
  if (entitlement?.source === "org") label = "وصول ضمن دائرة المذاكرة";
  const refusal = allowed
    ? null
    : describeRoomEntryRefusal({
        reason: "paywall",
        pricingAvailable: await isPricingPageServable(),
        supportHref: (await resolveSupportContact()).whatsappUrl,
      });
  return {
    allowed,
    reason: grace ? "grace" : entitlement ? "entitlement" : "paywall",
    grace,
    expiresAt: entitlement?.expiresAt ?? (grace ? new Date(ROOMS_PAID_STARTS_AT_ISO) : null),
    source: entitlement?.source ?? null,
    label,
    message: refusal?.message ?? null,
    actionHref: refusal?.actionHref ?? null,
    actionLabel: refusal?.actionLabel ?? null,
  };
}

async function resolveActiveEntitlement(userId: number, now = new Date()) {
  const db = await getDb();
  // A missing connection is a broken check, not a missing subscription.
  if (!db) throw new Error("Database unavailable");
  const personal = (await db.select().from(userAccessGrants).where(and(eq(userAccessGrants.userId, userId), eq(userAccessGrants.isRevoked, false), lte(userAccessGrants.startsAt, now), gt(userAccessGrants.expiresAt, now))).orderBy(desc(userAccessGrants.expiresAt)).limit(1))[0];
  if (personal) return personal;
  const memberships = await db.select({ organizationId: organizationMembers.organizationId }).from(organizationMembers).where(eq(organizationMembers.userId, userId));
  if (!memberships.length) return null;
  const orgIds = memberships.map((row) => row.organizationId);
  const orgGrant = (await db.select().from(userAccessGrants).where(and(inArray(userAccessGrants.organizationId, orgIds), eq(userAccessGrants.isRevoked, false), lte(userAccessGrants.startsAt, now), gt(userAccessGrants.expiresAt, now))).orderBy(desc(userAccessGrants.expiresAt)).limit(1))[0];
  return orgGrant ?? null;
}

export async function userHasRoomAccess(userId: number, role: string) {
  const snapshot = await getRoomAccessSnapshot(userId, role);
  return snapshot.allowed;
}

// FR-ADM-01: what the admin bell watches. Review latency is a named metric, so
// an order sitting unnoticed in the queue is the thing worth interrupting for.
export async function listAdminAlerts(limit = 20): Promise<AlertItem[]> {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const rows = await db
    .select({ order: subscriptionOrders, plan: businessPlans, user: users })
    .from(subscriptionOrders)
    .leftJoin(businessPlans, eq(businessPlans.id, subscriptionOrders.planId))
    .leftJoin(users, eq(users.id, subscriptionOrders.userId))
    .where(eq(subscriptionOrders.status, "pending"))
    .orderBy(desc(subscriptionOrders.createdAt))
    .limit(limit);
  return rows.map(({ order, plan, user }) => ({
    id: `order-pending-${order.id}`,
    title: "تحويل جديد بانتظار المراجعة",
    detail: [plan?.name, user?.name || user?.email, `رقم العملية ${order.transferReference}`].filter(Boolean).join(" · "),
    at: new Date(order.createdAt).toISOString(),
  }));
}

// What the student bell watches: their own order leaving the queue, and a
// grant opened for them. Scoped to one userId on purpose — a student is never
// told about anybody else's payment.
export async function listMyAlerts(userId: number, limit = 20): Promise<AlertItem[]> {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [orderRows, grantRows] = await Promise.all([
    db
      .select({ order: subscriptionOrders, plan: businessPlans })
      .from(subscriptionOrders)
      .leftJoin(businessPlans, eq(businessPlans.id, subscriptionOrders.planId))
      .where(and(eq(subscriptionOrders.userId, userId), inArray(subscriptionOrders.status, ["confirmed", "rejected"])))
      .orderBy(desc(subscriptionOrders.updatedAt))
      .limit(limit),
    db
      .select()
      .from(userAccessGrants)
      .where(and(eq(userAccessGrants.userId, userId), eq(userAccessGrants.source, "grant"), eq(userAccessGrants.isRevoked, false)))
      .orderBy(desc(userAccessGrants.createdAt))
      .limit(limit),
  ]);
  const orders = orderRows.map(({ order, plan }): AlertItem => ({
    // The status is part of the id, so a decision is a new alert even though
    // the order is the same row.
    id: `order-${order.id}-${order.status}`,
    title: order.status === "confirmed" ? "تم تأكيد تحويلك وفُتحت الغرف" : "لم يُقبل إقرار التحويل",
    detail: [plan?.name, order.note || (order.status === "confirmed" ? "الرفقة في انتظارك." : "راجع رقم العملية أو راسلنا.")].filter(Boolean).join(" · "),
    at: new Date(order.reviewedAt ?? order.updatedAt).toISOString(),
  }));
  // Only أجزخانة grants get their own alert: a paid or organization grant is
  // written by the same confirmation the order alert already announces.
  const grants = grantRows.map((grant): AlertItem => ({
    id: `grant-${grant.id}`,
    title: "فُتحت لك غرف المذاكرة بمنحة أجزخانة",
    detail: `حتى ${new Date(grant.expiresAt).toLocaleDateString("ar-EG", { timeZone: "Africa/Cairo" })} · الرفقة حق، لا منّة.`,
    at: new Date(grant.createdAt).toISOString(),
  }));
  return [...orders, ...grants].sort((left, right) => right.at.localeCompare(left.at)).slice(0, limit);
}

export async function getMyOrganization(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const membership = (await db.select().from(organizationMembers).where(eq(organizationMembers.userId, userId)).limit(1))[0];
  if (!membership) return null;
  const org = (await db.select().from(organizations).where(eq(organizations.id, membership.organizationId)).limit(1))[0];
  if (!org) return null;
  const members = await db.select({
    id: organizationMembers.id,
    userId: organizationMembers.userId,
    role: organizationMembers.role,
    name: users.name,
    email: users.email,
  }).from(organizationMembers).leftJoin(users, eq(users.id, organizationMembers.userId)).where(eq(organizationMembers.organizationId, org.id));
  return { ...org, myRole: membership.role, seatLimit: ORG_SEAT_LIMIT, members };
}

export async function inviteOrganizationMember(ownerUserId: number, email: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const normalized = email.trim().toLowerCase();
  await db.transaction(async (tx) => {
    const org = (await tx.select().from(organizations).where(eq(organizations.ownerUserId, ownerUserId)).limit(1))[0];
    if (!org) throw new Error("أنشئ اشتراك مؤسسة أولًا حتى تدعو رفاقك.");
    await tx.execute(sql`SELECT id FROM organizations WHERE id = ${org.id} FOR UPDATE`);
    const memberCount = (await tx.select({ value: count() }).from(organizationMembers).where(eq(organizationMembers.organizationId, org.id)))[0];
    const seats = Number(memberCount?.value);
    if (!Number.isFinite(seats)) throw new Error("تعذر قراءة عدد المقاعد. أعد المحاولة.");
    if (!canAddOrganizationSeat(seats)) throw new Error("اكتملت المقاعد الخمسة في دائرتك.");
    const target = (await tx.select().from(users).where(eq(users.email, normalized)).limit(1))[0];
    if (!target) throw new Error("لا يوجد حساب بهذا البريد بعد. اطلب من رفيقك إنشاء حساب أولًا.");
    const already = (await tx.select({ id: organizationMembers.id }).from(organizationMembers).where(and(eq(organizationMembers.organizationId, org.id), eq(organizationMembers.userId, target.id))).limit(1))[0];
    if (already) throw new Error("هذا الحساب داخل الدائرة بالفعل.");
    await tx.insert(organizationMembers).values({ organizationId: org.id, userId: target.id, role: "member" });
    await writeAudit({ actorUserId: ownerUserId, action: "invite_org_member", targetType: "organization", targetId: org.id, metadata: { invitedUserId: target.id, email: normalized } }, tx);
  });
  return { success: true } as const;
}

export async function removeOrganizationMember(ownerUserId: number, memberUserId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const org = (await db.select().from(organizations).where(eq(organizations.ownerUserId, ownerUserId)).limit(1))[0];
  if (!org) throw new Error("Organization not found");
  if (memberUserId === ownerUserId) throw new Error("لا يمكن إزالة مالك الدائرة.");
  await db.delete(organizationMembers).where(and(eq(organizationMembers.organizationId, org.id), eq(organizationMembers.userId, memberUserId)));
  return { success: true } as const;
}

export async function exportLaunchNoticeAudience() {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const rows = await db.select({ email: users.email, name: users.name }).from(users);
  const emails = Array.from(new Set(rows.map((row) => row.email?.trim().toLowerCase()).filter((email): email is string => Boolean(email))));
  return { emails, count: emails.length, ...CURRENT_USERS_NOTICE_EMAIL };
}

