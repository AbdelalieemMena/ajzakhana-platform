import { ORG_SEAT_LIMIT } from "../shared/saasPlans.js";
import { DEFAULT_SUPPORT_CONTACT } from "../shared/support.js";

export { DEFAULT_SAAS_PLANS, ORG_SEAT_LIMIT, organizationPerSeatCents, organizationSeatSavingsPercent, shouldShowNovemberBanner } from "../shared/saasPlans.js";

export const ROOMS_PAID_STARTS_AT_ISO = "2026-11-01T00:00:00+02:00";
export const ROOMS_PAID_STARTS_AT = new Date(ROOMS_PAID_STARTS_AT_ISO);

export type LaunchPhase = "beta" | "soft" | "full";

export function getLaunchPhase(value = process.env.LAUNCH_PHASE): LaunchPhase {
  return value === "beta" || value === "soft" ? value : "full";
}

export const ROOM_PAYWALL_MESSAGE =
  "غرف المذاكرة هبة الرفقة. من 1 نوفمبر تحتاج اشتراكًا أو منحة أجزخانة حتى تدخلها. يومك وموادك وعبادتك تبقى مجانية.";

export const ROOM_PAYWALL_PRICING_PATH = "/pricing";
export const ROOM_PAYWALL_PRICING_LABEL = "عرض الباقات";
export const ROOM_SUPPORT_LABEL = "راسلنا";
// Only the fallback: callers pass the configured contact route when they can
// read it, so an admin can correct the number without a deploy.
export const ROOM_SUPPORT_HREF = DEFAULT_SUPPORT_CONTACT.whatsappUrl;

// The entitlement query failed. Refuse entry, but never let the refusal read as
// «you did not pay» — the fault is ours and the user has nothing to fix.
export const ROOM_ACCESS_CHECK_FAILED_MESSAGE =
  "تعذّر التحقق من وصولك للغرف الآن. العطل مؤقت عندنا، لا في دفعك ولا في حسابك. أعد المحاولة بعد قليل.";

// The paywall stands, but /pricing has nothing to serve, so we must not send
// the user to a dead link.
export const ROOM_PAYWALL_PRICING_DOWN_MESSAGE =
  "صفحة الباقات لا تفتح الآن. راسلنا ونفتح لك باب الغرف يدويًا.";

export const ROOM_ACCESS_CHECK_FAILED_LABEL = "تعذر التحقق من وصول الغرف";

export type RoomEntryRefusalReason = "paywall" | "check_failed";

export type RoomEntryRefusal = {
  reason: RoomEntryRefusalReason;
  message: string;
  actionHref: string;
  actionLabel: string;
};

export function describeRoomEntryRefusal(input: {
  reason: RoomEntryRefusalReason;
  pricingAvailable?: boolean;
  supportHref?: string;
}): RoomEntryRefusal {
  const supportHref = input.supportHref || ROOM_SUPPORT_HREF;
  if (input.reason === "check_failed") {
    return {
      reason: "check_failed",
      message: `${ROOM_ACCESS_CHECK_FAILED_MESSAGE} ${ROOM_SUPPORT_LABEL}: ${supportHref}`,
      actionHref: supportHref,
      actionLabel: ROOM_SUPPORT_LABEL,
    };
  }
  if (input.pricingAvailable === false) {
    return {
      reason: "paywall",
      message: `${ROOM_PAYWALL_MESSAGE} ${ROOM_PAYWALL_PRICING_DOWN_MESSAGE} ${ROOM_SUPPORT_LABEL}: ${supportHref}`,
      actionHref: supportHref,
      actionLabel: ROOM_SUPPORT_LABEL,
    };
  }
  return {
    reason: "paywall",
    message: `${ROOM_PAYWALL_MESSAGE} ${ROOM_PAYWALL_PRICING_LABEL}: ${ROOM_PAYWALL_PRICING_PATH}`,
    actionHref: ROOM_PAYWALL_PRICING_PATH,
    actionLabel: ROOM_PAYWALL_PRICING_LABEL,
  };
}

export const CURRENT_USERS_NOTICE_EMAIL = {
  subject: "غرف أجزخانة من 1 نوفمبر — وباقي يومك يبقى لك مجانًا",
  body: `السلام عليكم،
شكرًا إنك جزء من أجزخانة.

يومك، موادك، عبادتك، ومساحتك هتفضل مجانية كما هي.
اللي هيتغيّر من 1 نوفمبر 2026: غرف المذاكرة الجماعية هتبقى باشتراك بسيط، عشان تفضل مساحة جدية للرفقة.

• فردي: 40 جنيه شهريًا، أو 400 جنيه سنويًا
• مؤسسة (حتى 5 أفراد): 180 جنيه شهريًا، أو 1800 جنيه سنويًا

الدفع بتحويل InstaPay أو Vodafone Cash من داخل أجزخانة، والتفعيل بعد ما نراجع رقم العملية.

لو الاشتراك مش مناسب لظرفك دلوقتي، راسلنا. نفتح لك الغرف بمنحة أجزخانة، بهدوء وبدون إحراج.

إلى 1 نوفمبر الغرف شغّالة كالمعتاد. بعد كده، الرفقة لها باب… والباقي مفتوح.

أجزخانة
جرعة تعينك على أن تُنجز أكثر، كل يوم.`,
};

export type DiscountLike = {
  discountType: "percent" | "fixed";
  value: number;
  startsAt: Date;
  endsAt: Date;
  isActive: boolean;
};

export function isDiscountWindowOpen(discount: DiscountLike, now = new Date()) {
  return discount.isActive && discount.startsAt <= now && discount.endsAt > now;
}

export function applyDiscountAmount(priceCents: number, discount: DiscountLike | null | undefined, now = new Date()) {
  if (!discount || !isDiscountWindowOpen(discount, now)) return priceCents;
  if (discount.discountType === "percent") {
    return Math.max(0, Math.round(priceCents * (1 - discount.value / 100)));
  }
  return Math.max(0, priceCents - discount.value);
}

/**
 * The window a purchase opens. `continuesFrom` is when the access it renews
 * runs out; a window never starts before now, but starts no earlier than that,
 * so renewing early adds the full duration on top of what is left.
 */
export function grantWindowFromDuration(durationDays: number, now = new Date(), continuesFrom: Date | null = null) {
  const startsAt = continuesFrom && continuesFrom > now ? continuesFrom : now;
  return {
    startsAt,
    expiresAt: new Date(startsAt.getTime() + durationDays * 24 * 60 * 60 * 1000),
  };
}

export function isRoomsGracePeriod(now = new Date(), phase = getLaunchPhase()) {
  if (phase === "soft" || phase === "beta") return true;
  return now < ROOMS_PAID_STARTS_AT;
}

export function canUseStudyRooms(input: {
  isAdmin?: boolean;
  hasActiveEntitlement: boolean;
  now?: Date;
  phase?: LaunchPhase;
}) {
  if (input.isAdmin) return true;
  if (isRoomsGracePeriod(input.now, input.phase)) return true;
  return input.hasActiveEntitlement;
}

export function canAddOrganizationSeat(currentCount: number) {
  return currentCount < ORG_SEAT_LIMIT;
}

export function assertOrderReviewable(status: string) {
  if (status !== "pending") throw new Error("Order already reviewed");
}

export function parseBetaCohort(raw = process.env.BETA_COHORT_EMAILS ?? "") {
  return new Set(
    raw
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function betaDiscountPercent(raw = process.env.BETA_DISCOUNT_PERCENT ?? "10") {
  const value = Number(raw);
  return Number.isFinite(value) ? Math.min(90, Math.max(0, value)) : 10;
}

export function applyLaunchPricing(input: {
  priceCents: number;
  email?: string | null;
  phase?: LaunchPhase;
  now?: Date;
}) {
  const phase = input.phase ?? getLaunchPhase();
  if (phase !== "beta") return input.priceCents;
  const email = input.email?.trim().toLowerCase();
  if (!email || !parseBetaCohort().has(email)) return input.priceCents;
  return Math.round(input.priceCents * (1 - betaDiscountPercent() / 100));
}

export function formatEgpFromCents(cents: number) {
  return `${(cents / 100).toLocaleString("ar-EG", { maximumFractionDigits: 0 })} ج.م`;
}
