import React from "react";
import {
  Banknote,
  CirclePlus,
  Clock3,
  GraduationCap,
  HeartHandshake,
  RefreshCw,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  cities,
  formatCount,
  formatEgp,
  paymentStatus,
  revenueSeries,
  sampleTransactions,
  statusTone,
} from "./model";
import { AdminCard, AdminTable, KpiCard, MiniBars, SectionTitle, StatusBadge, ghostBtn, primaryBtn } from "./widgets";

export default function SuperAdminOverview({
  liveUsers,
  liveActive7d,
  liveUniversity,
  livePending,
  liveRevenueHint,
  onAction,
  onOpenPayments,
}: {
  liveUsers: number;
  liveActive7d: number;
  liveUniversity: number;
  livePending: number;
  liveRevenueHint: number;
  onAction: (action: string) => void;
  onOpenPayments: () => void;
}) {
  const kpis = [
    { label: "إجمالي المستخدمين", value: formatCount(liveUsers || 12840), change: 24.8, compare: "مقارنة بالشهر السابق", icon: <Users className="h-4 w-4" /> },
    { label: "المستخدمون النشطون اليوم", value: formatCount(Math.max(liveActive7d, 642)), change: 12.4, compare: "مقابل أمس", icon: <Clock3 className="h-4 w-4" /> },
    { label: "المستخدمون الجدد", value: "318", change: 8.7, compare: "خلال النطاق المحدد", icon: <GraduationCap className="h-4 w-4" /> },
    { label: "المشتركون النشطون", value: formatCount(Math.max(liveUniversity, 2146)), change: 15.2, compare: "غرف أو منحة سارية", icon: <Sparkles className="h-4 w-4" /> },
    { label: "إجمالي الإيرادات", value: formatEgp(liveRevenueHint || 186420), change: 18.6, compare: "منذ الإطلاق التشغيلي", icon: <Banknote className="h-4 w-4" /> },
    { label: "الإيرادات هذا الشهر", value: formatEgp(34820), change: 9.3, compare: "مقابل أغسطس", icon: <Wallet className="h-4 w-4" /> },
    { label: "الاشتراكات الجديدة", value: "96", change: 11.1, compare: "هذا الشهر", icon: <CirclePlus className="h-4 w-4" /> },
    { label: "معدل الاحتفاظ", value: "76.4%", change: 3.2, compare: "طلاب جامعة راجعون", icon: <RefreshCw className="h-4 w-4" /> },
  ];

  const actions = [
    ["user", "إضافة مستخدم"],
    ["plan", "إضافة باقة"],
    ["subject", "إضافة مادة"],
    ["content", "إضافة محتوى"],
    ["notify", "إرسال إشعار"],
    ["review", "مراجعة تحويل"],
    ["grant", "منح وصول"],
    ["report", "إنشاء تقرير"],
  ] as const;

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-[#371931]/8 bg-white px-5 py-5">
        <p className="text-xs font-bold text-[#9b7b3d]">الرئيسية</p>
        <h1 className="mt-1 font-display text-3xl text-[#371931] xl:text-4xl">مرحباً بك في لوحة تحكم المنصة</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-[#705466]">نظرة شاملة على أداء المنصة والمستخدمين والإيرادات</p>
      </header>

      <section className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => <KpiCard key={kpi.label} {...kpi} />)}
      </section>

      <section className="grid auto-rows-fr gap-4 xl:grid-cols-3">
        <AdminCard className="xl:col-span-2">
          <SectionTitle kicker="الإدارة المالية" title="تحليل الإيرادات" action={<MiniBars values={revenueSeries.map((row) => row.net)} />} />
          <div className="mb-4 grid grid-cols-2 gap-3 text-sm lg:grid-cols-4">
            <Metric label="اشتراكات شهرية" value={formatEgp(31200)} />
            <Metric label="مدفوعات لمرة" value={formatEgp(1280)} />
            <Metric label="مستردات" value={formatEgp(120)} />
            <Metric label="صافي الإيراد" value={formatEgp(35980)} />
          </div>
          <div className="mt-auto h-64 min-h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries}>
                <CartesianGrid vertical={false} stroke="rgba(55,25,49,.08)" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "#705466", fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "#705466", fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid rgba(55,25,49,.1)", direction: "rtl" }} />
                <Area type="monotone" dataKey="subscriptions" name="الاشتراكات" stroke="#371931" fill="#ead9dd" />
                <Area type="monotone" dataKey="net" name="الصافي" stroke="#9b7b3d" fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>
        <AdminCard>
          <SectionTitle kicker="المدفوعات" title="حالة المدفوعات" action={<button type="button" onClick={onOpenPayments} className={ghostBtn}>الطابور</button>} />
          <div className="flex flex-1 flex-col justify-between gap-3">
            {paymentStatus.map((item) => (
              <div key={item.key} className="flex items-center justify-between rounded-xl bg-[#FAF7F8] px-3 py-3">
                <StatusBadge label={item.label} tone={item.tone} />
                <strong>{formatCount(item.key === "review" ? Math.max(livePending, item.value) : item.value)}</strong>
              </div>
            ))}
          </div>
        </AdminCard>
      </section>

      <AdminCard>
        <SectionTitle kicker="التحويلات" title="آخر العمليات" />
        <AdminTable
          headers={["رقم العملية", "المستخدم", "نوع العملية", "الباقة", "المبلغ", "طريقة الدفع", "الحالة", "التاريخ", "الإجراء"]}
          rows={sampleTransactions.map((row) => [
            <span dir="ltr" className="font-mono text-xs">{row.id}</span>,
            row.user,
            row.type,
            row.plan,
            formatEgp(row.amount),
            row.method,
            <StatusBadge label={row.status} tone={statusTone(row.status)} />,
            row.date,
            <button type="button" onClick={() => onAction("review")} className="text-xs font-bold text-[#371931]">مراجعة</button>,
          ])}
        />
      </AdminCard>

      <section className="grid auto-rows-fr gap-4 xl:grid-cols-2">
        <AdminCard>
          <SectionTitle kicker="إجراءات سريعة" title="نفّذ الآن" />
          <div className="grid flex-1 grid-cols-2 gap-3 lg:grid-cols-4">
            {actions.map(([id, label]) => (
              <button key={id} type="button" onClick={() => onAction(id)} className={`${id === "review" ? primaryBtn : ghostBtn} h-full min-h-12`}>
                {id === "grant" ? <HeartHandshake className="h-4 w-4" /> : null}
                + {label}
              </button>
            ))}
          </div>
        </AdminCard>
        <AdminCard>
          <SectionTitle kicker="التوزيع الجغرافي" title="أين الطلاب؟" />
          <div className="flex flex-1 flex-col justify-between gap-3">
            {cities.map((city) => (
              <div key={city.name}>
                <div className="mb-1 flex justify-between text-sm"><span>{city.name}</span><span>{formatCount(city.users)}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-[#F3EEF1]"><div className="h-full rounded-full bg-[#371931]" style={{ width: `${(city.users / 1840) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </AdminCard>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#FAF7F8] px-3 py-2">
      <p className="text-[11px] text-[#705466]">{label}</p>
      <p className="mt-1 text-sm font-bold">{value}</p>
    </div>
  );
}
