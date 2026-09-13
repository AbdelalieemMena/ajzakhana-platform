export const PEXELS = {
  admin: "https://images.pexels.com/photos/1181686/pexels-photo-1181686.jpeg?auto=compress&cs=tinysrgb&w=160",
  desk: "https://images.pexels.com/photos/5905709/pexels-photo-5905709.jpeg?auto=compress&cs=tinysrgb&w=800",
  users: [
    "https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=80",
    "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=80",
    "https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=80",
    "https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=80",
    "https://images.pexels.com/photos/1181519/pexels-photo-1181519.jpeg?auto=compress&cs=tinysrgb&w=80",
    "https://images.pexels.com/photos/614810/pexels-photo-614810.jpeg?auto=compress&cs=tinysrgb&w=80",
  ],
} as const;

export const MONTHS = ["مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر"];

export const revenueSeries = MONTHS.map((month, index) => ({
  month,
  subscriptions: [18400, 21200, 23800, 26100, 28400, 31200, 34820][index],
  oneTime: [1200, 900, 1400, 800, 1100, 950, 1280][index],
  refunds: [180, 90, 240, 60, 150, 80, 120][index],
  net: [19420, 22010, 24960, 26840, 29350, 32070, 35980][index],
}));

export const paymentStatus = [
  { key: "success", label: "ناجحة", value: 186, tone: "success" as const },
  { key: "review", label: "قيد المراجعة", value: 14, tone: "warning" as const },
  { key: "pending", label: "معلقة", value: 9, tone: "info" as const },
  { key: "failed", label: "فاشلة", value: 4, tone: "danger" as const },
  { key: "refunded", label: "مستردة", value: 3, tone: "neutral" as const },
];

export const sampleTransactions = [
  { id: "AJZ-88421", user: "سارة عبد اللطيف", plan: "رفيق الغرفة", amount: 40, method: "InstaPay", status: "ناجحة", date: "13 سبتمبر 2026", type: "اشتراك شهري" },
  { id: "AJZ-88418", user: "يوسف منّاع", plan: "دائرة المذاكرة", amount: 180, method: "فودافون كاش", status: "قيد المراجعة", date: "13 سبتمبر 2026", type: "اشتراك مؤسسة" },
  { id: "AJZ-88391", user: "هند كامل", plan: "عام من الرفقة", amount: 400, method: "InstaPay", status: "ناجحة", date: "12 سبتمبر 2026", type: "اشتراك سنوي" },
  { id: "AJZ-88370", user: "عمر الشافعي", plan: "رفيق الغرفة", amount: 40, method: "فودافون كاش", status: "معلقة", date: "11 سبتمبر 2026", type: "تجديد" },
  { id: "AJZ-88344", user: "ليلى حسن", plan: "رفيق الغرفة", amount: 40, method: "InstaPay", status: "فاشلة", date: "10 سبتمبر 2026", type: "اشتراك شهري" },
  { id: "AJZ-88312", user: "كرم فؤاد", plan: "دائرة المذاكرة", amount: 180, method: "InstaPay", status: "مستردة", date: "8 سبتمبر 2026", type: "إلغاء" },
];

export const sampleSubscriptions = [
  { user: "سارة عبد اللطيف", plan: "أساسي", start: "13 أغسطس 2026", renew: "13 أكتوبر 2026", payment: "ناجحة", status: "نشط" },
  { user: "يوسف منّاع", plan: "متقدم", start: "1 سبتمبر 2026", renew: "1 أكتوبر 2026", payment: "قيد المراجعة", status: "معلّق" },
  { user: "هند كامل", plan: "Premium", start: "2 يناير 2026", renew: "2 يناير 2027", payment: "ناجحة", status: "نشط" },
  { user: "عمر الشافعي", plan: "أساسي", start: "11 أغسطس 2026", renew: "11 سبتمبر 2026", payment: "معلقة", status: "قارب على الانتهاء" },
  { user: "ليلى حسن", plan: "مجاني", start: "4 سبتمبر 2026", renew: "—", payment: "—", status: "تجريبي" },
];

export const planDistribution = [
  { name: "مجاني", value: 61, fill: "#ead9dd" },
  { name: "أساسي", value: 24, fill: "#705466" },
  { name: "متقدم", value: 10, fill: "#5b334f" },
  { name: "Premium", value: 5, fill: "#371931" },
];

export const dauMau = [
  { day: "سبت", dau: 420, mau: 3180 },
  { day: "أحد", dau: 510, mau: 3210 },
  { day: "إثنين", dau: 680, mau: 3290 },
  { day: "ثلاثاء", dau: 640, mau: 3310 },
  { day: "أربعاء", dau: 710, mau: 3360 },
  { day: "خميس", dau: 590, mau: 3380 },
  { day: "جمعة", dau: 380, mau: 3402 },
];

export const hourlyActivity = [
  { hour: "6", value: 18 }, { hour: "8", value: 42 }, { hour: "10", value: 68 },
  { hour: "12", value: 54 }, { hour: "14", value: 47 }, { hour: "16", value: 81 },
  { hour: "18", value: 96 }, { hour: "20", value: 88 }, { hour: "22", value: 61 },
];

export const subjectsUsage = [
  { name: "علم الأدوية", hours: 186 },
  { name: "الكيمياء العضوية", hours: 142 },
  { name: "الشبكات", hours: 118 },
  { name: "الفقه", hours: 97 },
  { name: "مشروع التخرج", hours: 84 },
];

export const featureUsage = [
  { name: "لوحة اليوم", value: 34 },
  { name: "مؤقت التركيز", value: 22 },
  { name: "المواد", value: 18 },
  { name: "الغرف", value: 12 },
  { name: "العبادة", value: 9 },
  { name: "المساحة", value: 5 },
];

export const freeTools = [
  { name: "Pomodoro", total: 18420, daily: 312, weekly: 2140, users: 1860, growth: 14.2 },
  { name: "مؤقت التركيز", total: 22110, daily: 388, weekly: 2610, users: 2140, growth: 18.6 },
  { name: "مخطط الدراسة", total: 9640, daily: 141, weekly: 980, users: 870, growth: 9.1 },
  { name: "مدير المهام", total: 15120, daily: 256, weekly: 1760, users: 1490, growth: 11.4 },
  { name: "البطاقات", total: 4320, daily: 64, weekly: 410, users: 390, growth: 6.8 },
  { name: "الملاحظات", total: 7890, daily: 118, weekly: 760, users: 710, growth: 8.3 },
  { name: "مساعد الدراسة", total: 2150, daily: 41, weekly: 260, users: 240, growth: 21.0 },
  { name: "مخطط المادة", total: 5680, daily: 79, weekly: 520, users: 480, growth: 7.5 },
  { name: "حاسبة الدراسة", total: 1980, daily: 27, weekly: 180, users: 170, growth: 4.2 },
];

export const contentStats = [
  { label: "المواد", value: 428 },
  { label: "المقررات", value: 96 },
  { label: "المحاضرات", value: 2140 },
  { label: "المصادر", value: 870 },
  { label: "نشط", value: 3010 },
  { label: "معلّق", value: 37 },
  { label: "مبلّغ عنه", value: 6 },
];

export const systemServices = [
  { name: "واجهة API", status: "operational" as const, detail: "124ms" },
  { name: "قاعدة البيانات", status: "operational" as const, detail: "حمل 41%" },
  { name: "المصادقة", status: "operational" as const, detail: "OAuth جاهز" },
  { name: "بوابة الدفع", status: "warning" as const, detail: "تحويل يدوي" },
  { name: "الإشعارات", status: "operational" as const, detail: "تأخير 2ث" },
  { name: "التخزين", status: "operational" as const, detail: "38% مستخدم" },
  { name: "معالجة الملفات", status: "operational" as const, detail: "مستقر" },
  { name: "المهام الخلفية", status: "warning" as const, detail: "تذكيرات محلية" },
];

export const sampleActivity = [
  { time: "20:41", admin: "عبد العليم", action: "تأكيد تحويل", entity: "AJZ-88418 · يوسف منّاع" },
  { time: "19:12", admin: "عبد العليم", action: "منح وصول للغرف", entity: "هند كامل · 90 يومًا" },
  { time: "17:05", admin: "مشرف التشغيل", action: "تحديث باقة", entity: "دائرة المذاكرة · 180 ج" },
  { time: "14:28", admin: "عبد العليم", action: "تعديل محتوى الرئيسية", entity: "hero.headline" },
  { time: "11:03", admin: "مشرف الدعم", action: "إغلاق شكوى", entity: "#T-2041" },
];

export const sampleTickets = [
  { id: "T-2048", user: "نورهان عادل", topic: "تأخر تأكيد التحويل", status: "مفتوحة", date: "13 سبتمبر" },
  { id: "T-2041", user: "كرم فؤاد", topic: "غرفة لا يظهر فيها المؤقت", status: "قيد المعالجة", date: "12 سبتمبر" },
  { id: "T-2033", user: "هند كامل", topic: "طلب منحة أجزخانة", status: "مغلقة", date: "10 سبتمبر" },
];

export const sampleDevices = [
  { name: "Chrome · Windows", user: "سارة عبد اللطيف", last: "منذ 12 د", status: "نشط" },
  { name: "Safari · iPhone", user: "يوسف منّاع", last: "منذ ساعة", status: "نشط" },
  { name: "PWA · Android", user: "هند كامل", last: "أمس", status: "خامل" },
];

export const cities = [
  { name: "القاهرة", users: 1840 },
  { name: "الإسكندرية", users: 620 },
  { name: "الجيزة", users: 540 },
  { name: "المنصورة", users: 310 },
  { name: "أسيوط", users: 190 },
];

export function formatEgp(value: number) {
  return `${value.toLocaleString("ar-EG", { maximumFractionDigits: 0 })} ج.م`;
}

export function formatCount(value: number) {
  return value.toLocaleString("ar-EG");
}

export function statusTone(status: string) {
  if (["ناجحة", "نشط", "مغلقة", "operational"].includes(status)) return "success" as const;
  if (["قيد المراجعة", "قيد المعالجة", "قارب على الانتهاء", "warning", "معلّق"].includes(status)) return "warning" as const;
  if (["فاشلة", "down"].includes(status)) return "danger" as const;
  if (["معلقة", "تجريبي", "info"].includes(status)) return "info" as const;
  return "neutral" as const;
}

export function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll("\"", "\"\"")}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
