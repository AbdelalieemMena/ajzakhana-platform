/** Canonical launch thresholds. Admin views import this file; docs/product/SUCCESS_CRITERIA.md describes the same numbers. */

export const NORTH_STAR = {
  id: "complete_rhythm_days_per_active_user_per_week",
  name: "متوسط أيام الإيقاع المكتمل لكل مستخدم نشط في الأسبوع",
  definition:
    "يوم إيقاع مكتمل = يوم فيه جلسة تركيز (focus_sessions) وصف عبادة (daily_worship) لنفس المستخدم. المستخدم النشط = lastSignedIn داخل نافذة القياس.",
  population: "المستخدمون الذين سجّلوا دخولًا خلال نافذة الأسبوع",
  window: "أسبوع تقويمي يبدأ الاثنين Africa/Cairo",
} as const;

export const FUNNEL_WINDOW_DAYS = 30;
export const FUNNEL_POPULATION = "أول 30 يومًا بعد فتح نافذة القياس التجارية";
export const REVIEW_LATENCY_TARGET_HOURS = 12;

export const FUNNEL_TARGETS = [
  {
    id: "pricing_opens",
    label: "فتح صفحة التسعير",
    target: 50,
    population: "زيارات /pricing في cms_page_views",
  },
  {
    id: "transfer_step",
    label: "الوصول لخطوة تأكيد التحويل",
    target: 20,
    population: "طلبات اشتراك أُنشئت (أي حالة)",
  },
  {
    id: "admin_queue",
    label: "طلبات في طابور المشرف",
    target: 15,
    population: "subscription_orders بحالة pending خلال النافذة",
  },
  {
    id: "confirmed",
    label: "اشتراكات مؤكدة",
    target: 10,
    population: "subscription_orders بحالة confirmed خلال النافذة",
  },
  {
    id: "renew_day_60",
    label: "تجديد أو استمرار في اليوم 60",
    target: 6,
    population: "من أصل 10 مؤكدين: منح وصول لا تزال سارية بعد 60 يومًا",
  },
  {
    id: "attributed_shares",
    label: "مشاركات عامة تُعزى لتسجيل",
    target: 5,
    population: "مستخدمون جدد حُفظ لهم referredByShareToken",
  },
] as const;

export type FunnelStageId = (typeof FUNNEL_TARGETS)[number]["id"];

export const DECISION_RULE = {
  allMet: "الاستمرار في الجمع بالأسعار الحالية",
  aboutHalf: "إعادة التسعير دون إعادة بناء المنتج",
  underThird: "إيقاف الجمع والعودة إلى المقابلات",
} as const;
