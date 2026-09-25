// In-app support tickets.
//
// There is no helpdesk service and no mail provider (NFR-CST-01), so a ticket
// never leaves the database: the student writes a row, the operator reads it in
// the panel and answers through the support contact number the settings screen
// already exposes. Nothing here sends anything anywhere, and nothing should be
// added later that does.
import { and, desc, eq } from "drizzle-orm";

import { getDb } from "./db.js";
import { supportTickets, users } from "../drizzle/schema.js";

export const SUPPORT_TICKET_STATUSES = ["open", "in_review", "resolved"] as const;
export type SupportTicketStatus = (typeof SUPPORT_TICKET_STATUSES)[number];

export const SUPPORT_SUBJECT_MAX = 120;
export const SUPPORT_BODY_MAX = 4_000;

// One open ticket at a time per student. Not a rate limit for its own sake: a
// single operator reviews these by hand, and a queue where one person holds
// nine slots is a queue that answers nobody.
export const SUPPORT_OPEN_TICKET_LIMIT = 3;

const MESSAGES = {
  tooMany: "لديك طلبات مفتوحة بالفعل. انتظر ردّنا عليها قبل إرسال طلب جديد.",
  notFound: "هذه التذكرة غير موجودة.",
} as const;

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  return db;
}

export async function createSupportTicket(input: { userId: number; subject: string; body: string }) {
  const db = await requireDb();
  const subject = input.subject.replace(/\s+/g, " ").trim().slice(0, SUPPORT_SUBJECT_MAX);
  const body = input.body.trim().slice(0, SUPPORT_BODY_MAX);

  const open = await db.select({ id: supportTickets.id }).from(supportTickets)
    .where(and(eq(supportTickets.userId, input.userId), eq(supportTickets.status, "open")));
  if (open.length >= SUPPORT_OPEN_TICKET_LIMIT) throw new Error(MESSAGES.tooMany);

  const inserted = await db.insert(supportTickets)
    .values({ userId: input.userId, subject, body })
    .returning({ id: supportTickets.id });
  return { id: inserted[0]?.id ?? null };
}

/** A student's own tickets, so "تواصل معنا" can show what was already asked. */
export async function listMySupportTickets(userId: number) {
  const db = await requireDb();
  return db.select({
    id: supportTickets.id,
    subject: supportTickets.subject,
    status: supportTickets.status,
    adminNote: supportTickets.adminNote,
    createdAt: supportTickets.createdAt,
    resolvedAt: supportTickets.resolvedAt,
  })
    .from(supportTickets)
    .where(eq(supportTickets.userId, userId))
    .orderBy(desc(supportTickets.createdAt))
    .limit(20);
}

export async function listSupportTickets(status?: SupportTicketStatus) {
  const db = await requireDb();
  const rows = db.select({
    id: supportTickets.id,
    subject: supportTickets.subject,
    body: supportTickets.body,
    status: supportTickets.status,
    adminNote: supportTickets.adminNote,
    createdAt: supportTickets.createdAt,
    resolvedAt: supportTickets.resolvedAt,
    userId: supportTickets.userId,
    userName: users.name,
    userEmail: users.email,
  })
    .from(supportTickets)
    .innerJoin(users, eq(supportTickets.userId, users.id))
    .orderBy(desc(supportTickets.createdAt))
    .limit(200);
  return status ? rows.where(eq(supportTickets.status, status)) : rows;
}

export async function countSupportTicketsByStatus() {
  const db = await requireDb();
  const rows = await db.select({ status: supportTickets.status }).from(supportTickets);
  const counts: Record<SupportTicketStatus, number> = { open: 0, in_review: 0, resolved: 0 };
  for (const row of rows) {
    if (row.status in counts) counts[row.status] += 1;
  }
  return counts;
}

/**
 * Move a ticket along. Returns the ticket so the caller can write an audit
 * entry naming the student, which is what makes the activity feed readable.
 */
export async function setSupportTicketStatus(input: {
  id: number;
  status: SupportTicketStatus;
  adminNote?: string | null;
  adminId: number;
}) {
  const db = await requireDb();
  const existing = (await db.select().from(supportTickets).where(eq(supportTickets.id, input.id)).limit(1))[0];
  if (!existing) throw new Error(MESSAGES.notFound);

  const resolving = input.status === "resolved";
  await db.update(supportTickets).set({
    status: input.status,
    // An empty note must not erase a note written earlier in the thread.
    adminNote: input.adminNote?.trim() ? input.adminNote.trim() : existing.adminNote,
    resolvedBy: resolving ? input.adminId : null,
    resolvedAt: resolving ? new Date() : null,
  }).where(eq(supportTickets.id, input.id));

  return { id: existing.id, userId: existing.userId, subject: existing.subject, status: input.status };
}

export { MESSAGES as SUPPORT_MESSAGES };
