import React from "react";
import {
  Banknote,
  CirclePlus,
  Clock3,
  Flame,
  HeartHandshake,
  Sparkles,
  Users,
} from "lucide-react";
import { formatCount, formatEgp } from "./model";
import { AdminCard, AdminTable, EmptyState, KpiCard, SectionTitle, StatusBadge, ghostBtn, primaryBtn } from "./widgets";

export type DashboardKpiProps = {
  totalStudents: number;
  activeToday: number;
  confirmedRevenueEgp: number;
  activeSubscriptions: number;
};

export type AdminSubscriptionOrder = {
  id: number;
  amountCents: number;
  transferReference: string;
  status: string;
  provider?: string;
  createdAt?: Date | string;
  user?: { name?: string | null; email?: string | null } | null;
  plan?: { name?: string | null } | null;
};

function providerLabel(provider?: string) {
  if (provider === "vodafone_cash") return "فودافون كاش";
  if (provider === "instapay") return "InstaPay";
  return provider || "—";
}

function orderStatus(status: string) {
  if (status === "pending") return { label: "قيد المراجعة", tone: "warning" as const };
  if (status === "confirmed") return { label: "مؤكد", tone: "success" as const };
  return { label: "مرفوض", tone: "danger" as const };
}

export default function SuperAdminOverview({
  liveUsers,
  liveActive7d,
  liveUniversity,
  livePending,
  liveRevenueHint,
  liveOrders = [],
  liveKpis,
  kpisUnavailable = false,
  onAction,
  onOpenPayments,
  onReviewOrder,
}: {
  liveUsers: number;
  liveActive7d: number;
  liveUniversity: number;
  livePending: number;
  liveRevenueHint: number;
  liveOrders?: AdminSubscriptionOrder[];
  /** Counted in SQL by admin.dashboardKpis; absent while that query is in flight. */
  liveKpis?: DashboardKpiProps | null;
  /** True when the KPI query failed, so tiles say so instead of showing zero. */
  kpisUnavailable?: boolean;
  onAction: (action: string) => void;
  onOpenPayments: () => void;
  onReviewOrder?: (id: number, decision: "confirmed" | "rejected") => void;
}) {
  const pendingOrders = liveOrders.filter((order) => order.status === "pending");
  const reviewedOrders = liveOrders.filter((order) => order.status !== "pending").slice(0, 8);

  const orderRow = (order: AdminSubscriptionOrder) => {
    const badge = orderStatus(order.status);
    return [
      <span dir="ltr" className="font-mono text-xs">{order.transferReference}</span>,
      <div>
        <p>{order.user?.name || "بدون اسم"}</p>
        <p className="text-xs text-[#705466]" dir="ltr">{order.user?.email || "—"}</p>
      </div>,
      order.plan?.name || "—",
      formatEgp(order.amountCents / 100),
      providerLabel(order.provider),
      <StatusBadge label={badge.label} tone={badge.tone} />,
      order.createdAt ? new Date(order.createdAt).toLocaleString("ar-EG") : "—",
      order.status === "pending" && onReviewOrder ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onReviewOrder(order.id, "confirmed")} className={primaryBtn}>تأكيد</button>
          <button type="button" onClick={() => onReviewOrder(order.id, "rejected")} className={ghostBtn}>رفض</button>
        </div>
      ) : "—",
    ];
  };

  // These four come from admin.dashboardKpis, counted in SQL.
  //
  // `liveRevenueHint` used to be summed in the browser over `liveOrders`, which
  // the overview query caps at 100 rows, so confirmed revenue silently stopped
  // growing after the hundredth order. It survives only as the value shown
  // while the real query is still in flight, so the tile does not flash a zero
  // that looks like an answer.
  const kpiNumber = (value: number | undefined, fallback: number) =>
    kpisUnavailable ? "غير متاح" : formatCount(value ?? fallback);

  const kpis = [
    {
      label: "المستخدمون الكلي",
      value: kpiNumber(liveKpis?.totalStudents, liveUsers),
      // Students are the non-admin accounts: this schema's role column is
      // "user" or "admin", there is no "student" value to filter on.
      compare: "حسابات الطلاب، دون المشرفين",
      icon: <Users className="h-4 w-4" />,
    },
    {
      label: "نشطون اليوم",
      value: kpiNumber(liveKpis?.activeToday, 0),
      // Deliberately "did something" rather than "signed in": a focus session
      // or a worship entry today, Africa/Cairo.
      compare: "جلسة تركيز أو عبادة اليوم (توقيت القاهرة)",
      icon: <Flame className="h-4 w-4" />,
    },
    {
      label: "إيرادات مؤكدة",
      value: kpisUnavailable ? "غير متاح" : formatEgp(liveKpis?.confirmedRevenueEgp ?? liveRevenueHint),
      compare: "مجموع كل التحويلات المؤكدة",
      icon: <Banknote className="h-4 w-4" />,
    },
    {
      label: "اشتراكات نشطة",
      value: kpiNumber(liveKpis?.activeSubscriptions, liveUniversity),
      compare: "وصول لم ينتهِ ولم يُسحب",
      icon: <Sparkles className="h-4 w-4" />,
    },
    {
      label: "النشطون آخر 7 أيام",
      value: formatCount(liveActive7d),
      compare: "دخول مسجّل خلال الأسبوع",
      icon: <Clock3 className="h-4 w-4" />,
    },
    {
      label: "تحويلات قيد المراجعة",
      value: formatCount(livePending),
      compare: "بانتظار تأكيدك",
      icon: <CirclePlus className="h-4 w-4" />,
    },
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
        <p className="mt-2 max-w-2xl text-sm leading-7 text-[#705466]">راجع التحويلات يدويًا من هنا، ثم انظر لأداء المنصة.</p>
      </header>

      {/* KPI row sits above the queue: the operator should see the state of
          the platform before the list of things asking for their attention.
          Four across, so the four headline numbers share the first row and the
          two supporting ones fall to the second. */}
      <section className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => <KpiCard key={kpi.label} {...kpi} />)}
      </section>

      <AdminCard>
        <SectionTitle
          kicker="طابور التحصيل"
          title="ناس أبلغوا عن دفع الاشتراك"
          action={<button type="button" onClick={onOpenPayments} className={ghostBtn}>كل التحويلات</button>}
        />
        <p className="mb-4 text-sm leading-7 text-[#705466]">
          {livePending ? `${livePending} طلب بانتظار تأكيدك. راجع رقم العملية ثم افتح الغرف أو ارفض.` : "لا طلبات بانتظار المراجعة الآن."}
        </p>
        {pendingOrders.length ? (
          <AdminTable
            headers={["رقم العملية", "الشخص", "الباقة", "المبلغ", "الوسيلة", "الحالة", "التاريخ", "الإجراء"]}
            rows={pendingOrders.map(orderRow)}
            empty="لا تحويلات بانتظار المراجعة."
          />
        ) : (
          <EmptyState title="لا تحويلات بانتظارك" text="عندما يرسل طالب رقم InstaPay أو فودافون كاش من صفحة الباقات، يظهر هنا فورًا." />
        )}
      </AdminCard>

      {reviewedOrders.length ? (
        <AdminCard>
          <SectionTitle kicker="سجل قريب" title="تحويلات راجعتها" />
          <AdminTable
            headers={["رقم العملية", "الشخص", "الباقة", "المبلغ", "الوسيلة", "الحالة", "التاريخ", "الإجراء"]}
            rows={reviewedOrders.map(orderRow)}
          />
        </AdminCard>
      ) : null}

      <section className="grid auto-rows-fr gap-4 xl:grid-cols-3">
        <AdminCard>
          <SectionTitle kicker="المدفوعات" title="حالة التحويلات" action={<button type="button" onClick={onOpenPayments} className={ghostBtn}>الطابور</button>} />
          <div className="flex flex-1 flex-col justify-between gap-3">
            {[
              { label: "قيد المراجعة", tone: "warning" as const, value: livePending },
              { label: "مؤكدة", tone: "success" as const, value: liveOrders.filter((order) => order.status === "confirmed").length },
              { label: "مرفوضة", tone: "danger" as const, value: liveOrders.filter((order) => order.status === "rejected").length },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between rounded-xl bg-[#FAF7F8] px-3 py-3">
                <StatusBadge label={item.label} tone={item.tone} />
                <strong>{formatCount(item.value)}</strong>
              </div>
            ))}
          </div>
        </AdminCard>
        <AdminCard className="xl:col-span-2">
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
      </section>
    </div>
  );
}
