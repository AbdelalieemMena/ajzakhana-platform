// Arabic rendering for the operator activity feed and support tickets.
//
// The audit trail stores English action verbs (`confirm_order`, `grant_access`)
// because they are identifiers, not copy. Translating them at the edge keeps
// the stored value stable while the panel stays Arabic — and keeps the mapping
// in one place, so the feed and any future export cannot disagree.
//
// Pure on purpose: this is the part of the panel most likely to be wrong in a
// way nobody notices (a missing verb silently renders as a raw identifier), and
// it needs no database to test.

export type AuditActionKey =
  | "confirm_order"
  | "reject_order"
  | "grant_access"
  | "grant_scholarship"
  | "revoke_access"
  | "create_plan"
  | "update_plan"
  | "create_discount"
  | "update_discount"
  | "promote_admin"
  | "revoke_admin"
  | "issue_password_reset"
  | "invite_org_member"
  | "save_payment_method"
  | "resolve_ticket"
  | "update_ticket";

// Written as verbs with the admin as subject, because the feed reads
// "<name> <verb> <target>".
const ACTION_LABELS: Record<string, string> = {
  confirm_order: "أكّد تحويل",
  reject_order: "رفض تحويل",
  grant_access: "منح وصول الغرف",
  grant_scholarship: "منح منحة أجزخانة",
  revoke_access: "سحب وصول الغرف",
  create_plan: "أنشأ باقة",
  update_plan: "عدّل باقة",
  create_discount: "أنشأ كود خصم",
  update_discount: "عدّل كود خصم",
  promote_admin: "عيّن مشرفًا",
  revoke_admin: "سحب صلاحية مشرف",
  issue_password_reset: "أنشأ رابط استرجاع كلمة مرور",
  invite_org_member: "دعا عضوًا لدائرة",
  save_payment_method: "حدّث وسيلة تحويل",
  resolve_ticket: "حلّ تذكرة دعم",
  update_ticket: "حدّث تذكرة دعم",
};

const TARGET_LABELS: Record<string, string> = {
  subscription_order: "تحويل",
  user_access_grant: "وصول",
  business_plan: "باقة",
  business_discount: "خصم",
  business_payment_method: "وسيلة تحويل",
  organization: "دائرة",
  support_ticket: "تذكرة",
  user: "مستخدم",
};

/**
 * An unmapped verb returns the raw key rather than a friendly guess: an
 * operator seeing `archive_room` learns a new action exists and is unlabelled,
 * where "إجراء" would hide it.
 */
export function describeAuditAction(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

export function describeAuditTarget(targetType: string, targetId: number | null): string {
  const label = TARGET_LABELS[targetType] ?? targetType;
  return targetId ? `${label} ${targetId}` : label;
}

/** Arabic relative time, coarse on purpose — the feed is scanned, not audited to the second. */
export function timeAgo(value: Date | string, now: Date = new Date()): string {
  const at = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(at.getTime())) return "—";
  const seconds = Math.floor((now.getTime() - at.getTime()) / 1000);
  // A clock skew between browser and server must not print "منذ -3 دقائق".
  if (seconds < 60) return "الآن";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `منذ ${days} يومًا`;
  const months = Math.floor(days / 30);
  if (months < 12) return `منذ ${months} شهرًا`;
  return `منذ ${Math.floor(months / 12)} سنة`;
}

export const TICKET_STATUS_LABELS = {
  open: "مفتوح",
  in_review: "قيد المراجعة",
  resolved: "محلول",
} as const;

export type TicketStatusKey = keyof typeof TICKET_STATUS_LABELS;

export const TICKET_STATUS_ORDER: TicketStatusKey[] = ["open", "in_review", "resolved"];

export function ticketStatusTone(status: string): "warning" | "info" | "success" | "neutral" {
  if (status === "open") return "warning";
  if (status === "in_review") return "info";
  if (status === "resolved") return "success";
  return "neutral";
}

/**
 * FR-SUB churn warning: a grant inside this window is close enough to expiry
 * that the operator should act before it lapses.
 */
export const EXPIRY_WARNING_DAYS = 14;

export function isExpiringSoon(daysRemaining: number): boolean {
  return daysRemaining <= EXPIRY_WARNING_DAYS;
}

/** Short Arabic date for table cells. */
export function shortDate(value: Date | string): string {
  const at = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(at.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short", year: "numeric" }).format(at);
}

/**
 * Bar height in pixels for the sparkline cells, capped at 32px.
 *
 * A zero day gets a visible 2px stub rather than nothing: an empty cell reads
 * as missing data, a stub reads as a real zero.
 */
export const SPARK_MAX_PX = 32;

export function sparkHeight(value: number, max: number): number {
  if (max <= 0 || value <= 0) return 2;
  return Math.max(2, Math.round((value / max) * SPARK_MAX_PX));
}
