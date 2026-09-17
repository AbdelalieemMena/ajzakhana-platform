export const ORG_SEAT_LIMIT = 5;
export const ROOMS_PAID_STARTS_AT_ISO = "2026-11-01T00:00:00+02:00";
export const NOVEMBER_BANNER_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const NOVEMBER_BANNER_HEADING = "غرف المذاكرة من 1 نوفمبر";
export const NOVEMBER_BANNER_BODY =
  "غرف المذاكرة هتفضل مفتوحة لك مجانًا حتى 1 نوفمبر 2026 بتوقيت القاهرة. بعدها تبدأ الباقات المدفوعة: اشتراك فردي (40 ج/شهر) أو دائرة حتى خمسة (180 ج/شهر)، أو منحة أجزخانة. باقي أجزخانة يبقى مجاني.";
export const NOVEMBER_BANNER_CTA = "عرض الباقات";
export const NOVEMBER_BANNER_DISMISS = "إخفاء لأسبوع";

export function shouldShowNovemberBanner(now = new Date(), dismissedAt?: string | null) {
  if (now >= new Date(ROOMS_PAID_STARTS_AT_ISO)) return false;
  if (!dismissedAt) return true;
  const dismissed = Date.parse(dismissedAt);
  if (!Number.isFinite(dismissed)) return true;
  return now.getTime() - dismissed >= NOVEMBER_BANNER_WEEK_MS;
}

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

export function organizationPerSeatCents(plan: { priceCents: number; seatLimit: number }) {
  return Math.round(plan.priceCents / Math.max(1, plan.seatLimit));
}

export function organizationSeatSavingsPercent(
  individual = DEFAULT_SAAS_PLANS.find((plan) => plan.slug === "individual-monthly"),
  organization = DEFAULT_SAAS_PLANS.find((plan) => plan.slug === "org-monthly")
) {
  if (!individual || !organization) return 0;
  const solo = organizationPerSeatCents(individual);
  const circle = organizationPerSeatCents(organization);
  if (!solo) return 0;
  return Math.round((1 - circle / solo) * 100);
}

export function organizationSeatCopy() {
  const percent = organizationSeatSavingsPercent();
  const monthly = DEFAULT_SAAS_PLANS.find((plan) => plan.slug === "org-monthly");
  const yearly = DEFAULT_SAAS_PLANS.find((plan) => plan.slug === "org-yearly");
  const individualMonthly = DEFAULT_SAAS_PLANS.find((plan) => plan.slug === "individual-monthly");
  const individualYearly = DEFAULT_SAAS_PLANS.find((plan) => plan.slug === "individual-yearly");
  if (!monthly || !yearly || !individualMonthly || !individualYearly) return "";
  return `مقعد المؤسسة أوفر بنحو ${percent}٪ من الفردي: ${organizationPerSeatCents(monthly) / 100} ج.م بدل ${organizationPerSeatCents(individualMonthly) / 100} شهريًا، و${organizationPerSeatCents(yearly) / 100} بدل ${organizationPerSeatCents(individualYearly) / 100} سنويًا.`;
}
