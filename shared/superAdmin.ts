export const SUPER_ADMIN_SECTIONS = [
  "overview",
  "users",
  "subscriptions",
  "payments",
  "plans",
  "content",
  "subjects",
  "sources",
  "rooms",
  "analytics",
  "reports",
  "notifications",
  "tools",
  "support",
  "admins",
  "activity",
  "settings",
  "devices",
  "system",
] as const;

export type SuperAdminSection = (typeof SUPER_ADMIN_SECTIONS)[number];

export const SUPER_ADMIN_GROUPS = [
  {
    id: "platform",
    label: "إدارة المنصة",
    items: [
      { id: "overview", label: "نظرة عامة" },
      { id: "users", label: "المستخدمون" },
      { id: "rooms", label: "غرف المذاكرة" },
      { id: "notifications", label: "الإشعارات" },
      { id: "support", label: "الدعم والشكاوى" },
      { id: "admins", label: "إدارة المشرفين" },
    ],
  },
  {
    id: "finance",
    label: "الإدارة المالية",
    items: [
      { id: "subscriptions", label: "الاشتراكات" },
      { id: "payments", label: "المدفوعات والتحويلات" },
      { id: "plans", label: "الخطط والباقات" },
    ],
  },
  {
    id: "content",
    label: "إدارة المحتوى",
    items: [
      { id: "content", label: "المحتوى" },
      { id: "subjects", label: "المواد الدراسية" },
      { id: "sources", label: "المصادر" },
    ],
  },
  {
    id: "analytics",
    label: "التحليلات",
    items: [
      { id: "analytics", label: "التحليلات" },
      { id: "tools", label: "الأدوات المجانية" },
      { id: "reports", label: "التقارير" },
    ],
  },
  {
    id: "system",
    label: "النظام والأمان",
    items: [
      { id: "activity", label: "سجل الأنشطة" },
      { id: "settings", label: "إعدادات المنصة" },
      { id: "devices", label: "إدارة الأجهزة" },
      { id: "system", label: "حالة النظام" },
    ],
  },
] as const;

export function isSuperAdminSection(value: string | undefined): value is SuperAdminSection {
  return Boolean(value && SUPER_ADMIN_SECTIONS.includes(value as SuperAdminSection));
}

export function parseSuperAdminSection(value: string | undefined): SuperAdminSection {
  return isSuperAdminSection(value) ? value : "overview";
}
