export const TRIAL_DURATION_DAYS = 14;
export const ORG_SEAT_LIMIT = 5;
export const ROOMS_PAID_STARTS_AT = new Date("2026-11-01T00:00:00+02:00");

export const DEFAULT_SAAS_PLANS = [
  {
    slug: "individual-monthly",
    name: "رفيق الغرفة",
    description: "غرفة لك وحدك، كلما احتجت رفيق مذاكرة",
    priceCents: 4000,
    durationDays: 30,
    kind: "individual" as const,
    seatLimit: 1,
    marketingName: "اشتراك فردي",
    cadenceLabel: "شهريًا",
  },
  {
    slug: "individual-yearly",
    name: "عام من الرفقة",
    description: "سنة كاملة من غرف المذاكرة بسعر أوفر",
    priceCents: 40000,
    durationDays: 365,
    kind: "individual" as const,
    seatLimit: 1,
    marketingName: "اشتراك فردي",
    cadenceLabel: "سنويًا",
  },
  {
    slug: "org-monthly",
    name: "دائرة المذاكرة",
    description: "دفعة أو مجموعة حتى خمسة، في غرفة واحدة",
    priceCents: 18000,
    durationDays: 30,
    kind: "organization" as const,
    seatLimit: ORG_SEAT_LIMIT,
    marketingName: "اشتراك مؤسسة",
    cadenceLabel: "شهريًا",
  },
  {
    slug: "org-yearly",
    name: "عام الجماعة",
    description: "خمسة مقاعد لسنة دراسية كاملة",
    priceCents: 180000,
    durationDays: 365,
    kind: "organization" as const,
    seatLimit: ORG_SEAT_LIMIT,
    marketingName: "اشتراك مؤسسة",
    cadenceLabel: "سنويًا",
  },
] as const;

export const ROOM_PAYWALL_MESSAGE =
  "غرف المذاكرة هبة الرفقة. من 1 نوفمبر تحتاج اشتراكًا أو منحة أجزخانة حتى تدخلها. يومك وموادك وعبادتك تبقى مجانية.";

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

export function grantWindowFromDuration(durationDays: number, now = new Date()) {
  return {
    startsAt: now,
    expiresAt: new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000),
  };
}

export function isRoomsGracePeriod(now = new Date()) {
  return now < ROOMS_PAID_STARTS_AT;
}

export function canUseStudyRooms(input: {
  isAdmin?: boolean;
  hasActiveEntitlement: boolean;
  now?: Date;
}) {
  if (input.isAdmin) return true;
  if (isRoomsGracePeriod(input.now)) return true;
  return input.hasActiveEntitlement;
}

export function formatEgpFromCents(cents: number) {
  return `${(cents / 100).toLocaleString("ar-EG", { maximumFractionDigits: 0 })} ج.م`;
}
