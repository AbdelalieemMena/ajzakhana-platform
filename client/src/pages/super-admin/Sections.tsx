import React, { useMemo, useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SuperAdminSection } from "@shared/superAdmin";
import {
  PEXELS,
  contentStats,
  dauMau,
  downloadCsv,
  featureUsage,
  formatCount,
  formatEgp,
  freeTools,
  hourlyActivity,
  planDistribution,
  sampleActivity,
  sampleDevices,
  sampleSubscriptions,
  sampleTickets,
  sampleTransactions,
  statusTone,
  subjectsUsage,
  systemServices,
} from "./model";
import { AdminCard, AdminTable, EmptyState, Field, SectionTitle, StatusBadge, fieldClass, ghostBtn, primaryBtn } from "./widgets";
import { trpc } from "@/lib/trpc";

export default function SuperAdminSections({
  section,
  search,
  liveUsers,
  liveOrders,
  livePlans,
  liveAudit,
  onReviewOrder,
  onGrant,
}: {
  section: SuperAdminSection;
  search: string;
  liveUsers: Array<{ id: number; name: string | null; email: string | null; role: string; lastSignedIn: Date | string; access?: { active?: boolean; plan?: { name?: string } | null } | null }>;
  liveOrders: Array<{ id: number; user?: { name?: string | null; email?: string | null } | null; plan?: { name?: string | null } | null; amountCents: number; transferReference: string; status: string; createdAt?: Date | string }>;
  livePlans: Array<{ id: number; name: string; slug: string; priceCents: number; durationDays: number; isActive: boolean }>;
  liveAudit: Array<{ id: number; action: string; targetType: string; targetId?: number | null; createdAt: Date | string }>;
  onReviewOrder: (id: number, decision: "confirmed" | "rejected") => void;
  onGrant: (userId: number) => void;
}) {
  const query = search.trim();
  if (section === "users") return <UsersSection users={liveUsers} query={query} onGrant={onGrant} />;
  if (section === "payments") return <PaymentsSection orders={liveOrders} query={query} onReviewOrder={onReviewOrder} />;
  if (section === "plans") return <PlansSection plans={livePlans} />;
  if (section === "subscriptions") return <SubscriptionsSection query={query} />;
  if (section === "analytics") return <AnalyticsSection />;
  if (section === "tools") return <ToolsSection />;
  if (section === "content" || section === "subjects" || section === "sources") return <ContentSection />;
  if (section === "rooms") return <RoomsSection />;
  if (section === "reports") return <ReportsSection />;
  if (section === "notifications") return <NotificationsSection />;
  if (section === "support") return <SupportSection query={query} />;
  if (section === "admins") return <AdminsSection users={liveUsers} />;
  if (section === "activity") return <ActivitySection audit={liveAudit} />;
  if (section === "settings") return <SettingsSection />;
  if (section === "devices") return <DevicesSection />;
  if (section === "system") return <SystemSection />;
  return null;
}

function UsersSection({ users, query, onGrant }: { users: SuperAdminSectionsProps["liveUsers"]; query: string; onGrant: (id: number) => void }) {
  const [page, setPage] = useState(1);
  const filtered = users.filter((user) => `${user.name ?? ""} ${user.email ?? ""}`.includes(query));
  const slice = filtered.slice((page - 1) * 8, page * 8);
  return (
    <Page title="المستخدمون" sub="حسابات المنصة، آخر دخول، وحالة وصول الغرف.">
      <AdminCard>
        <AdminTable
          headers={["المستخدم", "البريد", "آخر دخول", "الدور", "الوصول", "إجراء"]}
          empty="لا يوجد مستخدم مطابق للبحث."
          rows={slice.map((user, index) => [
            <div className="flex items-center gap-2"><img src={PEXELS.users[index % PEXELS.users.length]} alt="" className="h-8 w-8 rounded-full object-cover" /><span>{user.name || "بدون اسم"}</span></div>,
            <span dir="ltr" className="text-xs">{user.email || "—"}</span>,
            new Date(user.lastSignedIn).toLocaleString("ar-EG"),
            user.role === "admin" ? "مشرف" : "طالب",
            user.access?.active ? <StatusBadge label={user.access.plan?.name || "منحة"} tone="success" /> : <StatusBadge label="بدون وصول" tone="neutral" />,
            <button type="button" onClick={() => onGrant(user.id)} className="text-xs font-bold">منح وصول</button>,
          ])}
        />
        <Pager page={page} total={filtered.length} onPage={setPage} />
      </AdminCard>
    </Page>
  );
}

function PaymentsSection({ orders, query, onReviewOrder }: { orders: SuperAdminSectionsProps["liveOrders"]; query: string; onReviewOrder: SuperAdminSectionsProps["onReviewOrder"] }) {
  const [status, setStatus] = useState("الكل");
  const liveRows = orders.filter((order) => `${order.user?.name ?? ""} ${order.transferReference}`.includes(query));
  const sampleRows = sampleTransactions.filter((row) => status === "الكل" || row.status === status);
  return (
    <Page title="المدفوعات والتحويلات" sub="طابور InstaPay وفودافون كاش. التفعيل بعد المراجعة اليدوية.">
      <div className="mb-4 flex flex-wrap gap-2">
        {["الكل", "قيد المراجعة", "ناجحة", "معلقة", "فاشلة", "مستردة"].map((item) => (
          <button key={item} type="button" onClick={() => setStatus(item)} className={status === item ? primaryBtn : ghostBtn}>{item}</button>
        ))}
      </div>
      <AdminCard>
        {liveRows.length ? (
          <AdminTable
            headers={["رقم العملية", "المستخدم", "الباقة", "المبلغ", "الحالة", "إجراء"]}
            rows={liveRows.map((order) => [
              <span dir="ltr">{order.transferReference}</span>,
              order.user?.name || order.user?.email || "—",
              order.plan?.name || "—",
              formatEgp(order.amountCents / 100),
              order.status === "pending" ? <StatusBadge label="قيد المراجعة" tone="warning" /> : order.status === "confirmed" ? <StatusBadge label="ناجحة" tone="success" /> : <StatusBadge label="مرفوضة" tone="danger" />,
              order.status === "pending" ? (
                <div className="flex gap-2">
                  <button type="button" onClick={() => onReviewOrder(order.id, "confirmed")} className={primaryBtn}>تأكيد</button>
                  <button type="button" onClick={() => onReviewOrder(order.id, "rejected")} className={ghostBtn}>رفض</button>
                </div>
              ) : "—",
            ])}
          />
        ) : (
          <AdminTable
            headers={["رقم العملية", "المستخدم", "النوع", "الباقة", "المبلغ", "الطريقة", "الحالة"]}
            rows={sampleRows.map((row) => [
              row.id,
              row.user,
              row.type,
              row.plan,
              formatEgp(row.amount),
              row.method,
              <StatusBadge label={row.status} tone={statusTone(row.status)} />,
            ])}
          />
        )}
      </AdminCard>
    </Page>
  );
}

function PlansSection({ plans }: { plans: SuperAdminSectionsProps["livePlans"] }) {
  return (
    <Page title="الخطط والباقات" sub="فردي 40/400 ودائرة حتى خمسة 180/1800.">
      <div className="grid auto-rows-fr gap-4 md:grid-cols-2">
        {(plans.length ? plans : [
          { id: 1, name: "رفيق الغرفة", slug: "individual-monthly", priceCents: 4000, durationDays: 30, isActive: true },
          { id: 2, name: "دائرة المذاكرة", slug: "org-monthly", priceCents: 18000, durationDays: 30, isActive: true },
        ]).map((plan) => (
          <AdminCard key={plan.id}>
            <p className="text-xs font-bold text-[#9b7b3d]">{plan.slug}</p>
            <h3 className="mt-1 font-display text-2xl">{plan.name}</h3>
            <p className="mt-2 text-sm text-[#705466]">{formatEgp(plan.priceCents / 100)} · {plan.durationDays} يومًا</p>
            <div className="mt-4"><StatusBadge label={plan.isActive ? "مفعّلة" : "متوقفة"} tone={plan.isActive ? "success" : "neutral"} /></div>
          </AdminCard>
        ))}
      </div>
    </Page>
  );
}

function SubscriptionsSection({ query }: { query: string }) {
  const rows = sampleSubscriptions.filter((row) => row.user.includes(query));
  return (
    <Page title="الاشتراكات" sub="نشط، جديد، ينتهي، ملغى، تجريبي، ومعدل التحويل.">
      <div className="mb-4 grid auto-rows-fr gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {[
          ["نشطة", "2,146"],
          ["جديدة", "96"],
          ["تنتهي قريبًا", "41"],
          ["ملغاة", "18"],
          ["تجريبية", "312"],
          ["تحويل", "14.8%"],
        ].map(([label, value]) => (
          <AdminCard key={label}><p className="text-xs text-[#705466]">{label}</p><p className="mt-2 font-display text-2xl">{value}</p></AdminCard>
        ))}
      </div>
      <div className="grid auto-rows-fr gap-4 xl:grid-cols-[.8fr_1.2fr]">
        <AdminCard>
          <SectionTitle title="توزيع الباقات" />
          {planDistribution.map((plan) => (
            <div key={plan.name} className="mb-3">
              <div className="mb-1 flex justify-between text-sm"><span>{plan.name}</span><span>{plan.value}%</span></div>
              <div className="h-2 rounded-full bg-[#F3EEF1]"><div className="h-full rounded-full" style={{ width: `${plan.value}%`, background: plan.fill }} /></div>
            </div>
          ))}
        </AdminCard>
        <AdminCard>
          <AdminTable
            headers={["المستخدم", "الباقة", "البداية", "التجديد", "الدفع", "الحالة"]}
            rows={rows.map((row) => [row.user, row.plan, row.start, row.renew, row.payment, <StatusBadge label={row.status} tone={statusTone(row.status)} />])}
          />
        </AdminCard>
      </div>
    </Page>
  );
}

function AnalyticsSection() {
  return (
    <Page title="تحليلات المستخدمين والمذاكرة" sub="DAU/MAU، التسجيل، الاحتفاظ، وساعات التركيز.">
      <div className="mb-4 grid auto-rows-fr gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["إجمالي المستخدمين", "12,840"],
          ["نشطون", "3,402"],
          ["تسجيلات جديدة", "318"],
          ["راجعون", "2,110"],
          ["DAU", "642"],
          ["MAU", "3,402"],
          ["احتفاظ", "76.4%"],
          ["تسرّب", "4.1%"],
        ].map(([label, value]) => (
          <AdminCard key={label}><p className="text-xs text-[#705466]">{label}</p><p className="mt-2 font-display text-2xl">{value}</p></AdminCard>
        ))}
      </div>
      <div className="grid auto-rows-fr gap-4 xl:grid-cols-2">
        <AdminCard>
          <SectionTitle title="DAU / MAU" />
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dauMau}>
                <CartesianGrid vertical={false} stroke="rgba(55,25,49,.08)" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ direction: "rtl" }} />
                <Line type="monotone" dataKey="dau" name="يومي" stroke="#371931" strokeWidth={2} />
                <Line type="monotone" dataKey="mau" name="شهري" stroke="#9b7b3d" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>
        <AdminCard>
          <SectionTitle title="النشاط حسب الساعة" />
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyActivity}>
                <CartesianGrid vertical={false} stroke="rgba(55,25,49,.08)" />
                <XAxis dataKey="hour" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ direction: "rtl" }} />
                <Bar dataKey="value" name="جلسات" fill="#371931" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>
        <AdminCard>
          <SectionTitle title="أكثر المواد مذاكرة" />
          {subjectsUsage.map((item) => (
            <div key={item.name} className="mb-2 flex justify-between text-sm"><span>{item.name}</span><span>{item.hours} ساعة</span></div>
          ))}
        </AdminCard>
        <AdminCard>
          <SectionTitle title="أكثر الميزات استخدامًا" />
          {featureUsage.map((item) => (
            <div key={item.name} className="mb-2">
              <div className="mb-1 flex justify-between text-sm"><span>{item.name}</span><span>{item.value}%</span></div>
              <div className="h-2 rounded-full bg-[#F3EEF1]"><div className="h-full rounded-full bg-[#5b334f]" style={{ width: `${item.value * 2.4}%` }} /></div>
            </div>
          ))}
        </AdminCard>
      </div>
    </Page>
  );
}

function ToolsSection() {
  const popular = useMemo(() => [...freeTools].sort((a, b) => b.daily - a.daily)[0], []);
  return (
    <Page title="الأدوات المجانية" sub={`الأكثر استخدامًا اليوم: ${popular.name}.`}>
      <AdminCard>
        <AdminTable
          headers={["الأداة", "إجمالي الاستخدام", "يومي", "أسبوعي", "مستخدمون فريدون", "النمو"]}
          rows={freeTools.map((tool) => [tool.name, formatCount(tool.total), formatCount(tool.daily), formatCount(tool.weekly), formatCount(tool.users), `+${tool.growth}%`])}
        />
      </AdminCard>
    </Page>
  );
}

function ContentSection() {
  return (
    <Page title="المحتوى والمواد والمصادر" sub="أداء المحتوى النشط والمعلّق والمبلّغ عنه.">
      <div className="mb-4 grid auto-rows-fr gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {contentStats.map((item) => (
          <AdminCard key={item.label}><p className="text-xs text-[#705466]">{item.label}</p><p className="mt-2 font-display text-2xl">{formatCount(item.value)}</p></AdminCard>
        ))}
      </div>
      <AdminCard>
        <AdminTable
          headers={["العنصر", "النوع", "المشاهدات", "الحالة"]}
          rows={[
            ["محاضرة الجهاز العصبي", "محاضرة", "1,240", <StatusBadge label="نشط" tone="success" />],
            ["مرجع الشبكات", "مصدر", "430", <StatusBadge label="نشط" tone="success" />],
            ["ملخص الفقه", "مادة", "88", <StatusBadge label="معلّق" tone="warning" />],
            ["ملف مرفوع بلا مصدر", "بلاغ", "12", <StatusBadge label="مبلّغ عنه" tone="danger" />],
          ]}
        />
      </AdminCard>
    </Page>
  );
}

function RoomsSection() {
  return (
    <Page title="غرف المذاكرة" sub="السلعة المدفوعة بعد 1 نوفمبر. حتى ذلك الحين مفتوحة بفترة سماح.">
      <div className="grid auto-rows-fr gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["غرف نشطة", "186"],
          ["جلسات اليوم", "74"],
          ["متوسط الأعضاء", "3.4"],
          ["غرف مشروع تخرج", "29"],
        ].map(([label, value]) => (
          <AdminCard key={label}><p className="text-xs text-[#705466]">{label}</p><p className="mt-2 font-display text-2xl">{value}</p></AdminCard>
        ))}
      </div>
    </Page>
  );
}

function ReportsSection() {
  const metrics = trpc.business.admin.metrics.useQuery({ days: 30 });
  const notice = trpc.business.admin.exportNotice.useQuery();
  const data = metrics.data;
  const figure = (result: { ok: true; value: unknown } | { ok: false; error: string } | undefined) => {
    if (!result) return "…";
    if (!result.ok) return "غير متاح";
    return String(result.value ?? "—");
  };
  const downloadEmails = () => {
    const emails = notice.data?.emails ?? [];
    const body = [notice.data?.subject ?? "", notice.data?.body ?? "", "", ...emails].join("\n");
    const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ajzakhana-launch-notice.txt";
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Page title="التقارير التشغيلية" sub="جداول لا رسوم. أرقام الإطلاق بجانب أهدافها، وكل رقم يعرض نافذته.">
      {metrics.isError ? <EmptyState title="تعذر تحميل المقاييس" text="الصلاحية أو قاعدة البيانات." /> : null}
      <AdminCard>
        <p className="text-xs text-[#705466]">النافذة: {data?.window.label ?? "آخر 30 يومًا"} · الأسبوع: {data?.week.label ?? "—"}</p>
        <AdminTable
          headers={["المقياس", "القيمة", "الحالة"]}
          rows={[
            ["تسجيلات النافذة", figure(data?.dailySignups), data?.window.label ?? ""],
            ["نشطون أسبوعيًا", figure(data?.weeklyActive), data?.week.label ?? ""],
            ["نشطون شهريًا", figure(data?.monthlyActive), data?.window.label ?? ""],
            ["تفعيل (جلسة + عبادة)", figure(data?.activation), data?.window.label ?? ""],
            ["النجم القطبي", figure(data?.northStar), data?.week.label ?? ""],
            ["تبنّي الغرف", figure(data?.roomAdoption), data?.window.label ?? ""],
            ["تكرار الغرفة", figure(data?.repeatRoom), "كل الأعضاء"],
            ["وسيط زمن المراجعة (ساعة)", figure(data?.reviewLatency), `هدف أقل من ${data?.reviewLatencyTargetHours ?? 12} ساعة`],
            ["مشاركات الشارات", figure(data?.shares), data?.window.label ?? ""],
          ]}
        />
      </AdminCard>
      <AdminCard>
        <SectionTitle title="القمع مقابل الأهداف" />
        <AdminTable
          headers={["المرحلة", "الفعلي", "الهدف", "الفرق", "السكان"]}
          rows={(data?.funnel.value ?? []).map((row) => [
            row.label,
            row.unavailable ? "غير متاح" : String(row.actual ?? "—"),
            String(row.target),
            row.unavailable ? "—" : String(row.variance ?? "—"),
            row.population,
          ])}
        />
      </AdminCard>
      <AdminCard>
        <SectionTitle title="تصدير البريد اليدوي" />
        <p className="text-sm leading-7 text-[#705466]">قالب عربي للإنفاذ اليدوي. لا مزوّد بريد. المشرف فقط.</p>
        <button type="button" onClick={downloadEmails} className={`${primaryBtn} mt-3`}>تنزيل القائمة والقالب</button>
      </AdminCard>
    </Page>
  );
}

function NotificationsSection() {
  return (
    <Page title="الإشعارات" sub="إرسال تنبيه تشغيلي داخل التطبيق دون خدمة بريد مدفوعة.">
      <AdminCard>
        <Field label="العنوان"><input className={fieldClass} defaultValue="تذكير غرف 1 نوفمبر" /></Field>
        <div className="mt-3">
          <Field label="النص"><textarea className={`${fieldClass} min-h-28`} defaultValue="الغرف تبقى مفتوحة مجانًا حتى 1 نوفمبر. بعدها باشتراك أو منحة أجزخانة." /></Field>
        </div>
        <button type="button" className={`${primaryBtn} mt-4`}>جدولة الإرسال</button>
      </AdminCard>
    </Page>
  );
}

function SupportSection({ query }: { query: string }) {
  const rows = sampleTickets.filter((row) => `${row.user} ${row.topic}`.includes(query));
  return (
    <Page title="الدعم والشكاوى" sub="طلبات التشغيل ومنح الوصول، بصياغة كريمة.">
      <AdminCard>
        <AdminTable
          headers={["الرقم", "المستخدم", "الموضوع", "الحالة", "التاريخ"]}
          rows={rows.map((row) => [row.id, row.user, row.topic, <StatusBadge label={row.status} tone={statusTone(row.status)} />, row.date])}
        />
      </AdminCard>
    </Page>
  );
}

function AdminsSection({ users }: { users: SuperAdminSectionsProps["liveUsers"] }) {
  const admins = users.filter((user) => user.role === "admin");
  return (
    <Page title="إدارة المشرفين" sub="المالك فقط يضيف أو يسحب دور مدير.">
      <AdminCard>
        {admins.length ? (
          <AdminTable
            headers={["الاسم", "البريد", "الدور"]}
            rows={admins.map((user) => [user.name || "—", user.email || "—", "مشرف"])}
          />
        ) : <EmptyState title="لا مشرفون ظاهرون في هذه الجلسة" text="بعد تسجيل سوبر أدمن ستظهر الأسماء هنا." />}
      </AdminCard>
    </Page>
  );
}

function ActivitySection({ audit }: { audit: SuperAdminSectionsProps["liveAudit"] }) {
  const rows = audit.length
    ? audit.map((entry) => [new Date(entry.createdAt).toLocaleString("ar-EG"), "مشرف", entry.action, `${entry.targetType} ${entry.targetId ?? ""}`])
    : sampleActivity.map((entry) => [entry.time, entry.admin, entry.action, entry.entity]);
  return (
    <Page title="سجل الأنشطة" sub="دخول، تحويلات، منح، محتوى، وإعدادات.">
      <AdminCard>
        <AdminTable headers={["الوقت", "المشرف", "الإجراء", "العنصر"]} rows={rows} />
      </AdminCard>
    </Page>
  );
}

function SettingsSection() {
  return (
    <Page title="إعدادات المنصة" sub="هوية التشغيل، فترة السماح، وأرقام التحويل.">
      <AdminCard>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="اسم المنصة"><input className={fieldClass} defaultValue="أجزخانة" /></Field>
          <Field label="تفعيل الغرف"><input className={fieldClass} defaultValue="1 نوفمبر 2026" /></Field>
          <Field label="InstaPay"><input className={fieldClass} defaultValue="01154061733" /></Field>
          <Field label="فودافون كاش"><input className={fieldClass} defaultValue="01032868503" /></Field>
        </div>
        <button type="button" className={`${primaryBtn} mt-4`}>حفظ الإعدادات</button>
      </AdminCard>
    </Page>
  );
}

function DevicesSection() {
  return (
    <Page title="إدارة الأجهزة" sub="جلسات المتصفح وPWA النشطة.">
      <AdminCard>
        <AdminTable
          headers={["الجهاز", "المستخدم", "آخر ظهور", "الحالة"]}
          rows={sampleDevices.map((row) => [row.name, row.user, row.last, <StatusBadge label={row.status} tone={statusTone(row.status)} />])}
        />
      </AdminCard>
    </Page>
  );
}

function SystemSection() {
  return (
    <Page title="حالة النظام" sub="صحة الخدمات، زمن الاستجابة، ومعدل الأخطاء.">
      <div className="mb-4 grid auto-rows-fr gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["زمن الاستجابة", "124ms"],
          ["طلبات API", "48,210"],
          ["معدل الأخطاء", "0.18%"],
          ["جلسات نشطة", "642"],
        ].map(([label, value]) => (
          <AdminCard key={label}><p className="text-xs text-[#705466]">{label}</p><p className="mt-2 font-display text-2xl">{value}</p></AdminCard>
        ))}
      </div>
      <AdminCard>
        <AdminTable
          headers={["الخدمة", "الحالة", "التفصيل"]}
          rows={systemServices.map((item) => [
            item.name,
            <StatusBadge label={item.status === "operational" ? "تعمل" : item.status === "warning" ? "تنبيه" : "متوقفة"} tone={item.status === "operational" ? "success" : "warning"} />,
            item.detail,
          ])}
        />
      </AdminCard>
    </Page>
  );
}

function Page({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl text-[#371931]">{title}</h1>
        <p className="mt-1 text-sm text-[#705466]">{sub}</p>
      </header>
      {children}
    </div>
  );
}

function Pager({ page, total, onPage }: { page: number; total: number; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / 8));
  return (
    <div className="mt-4 flex items-center justify-between text-xs text-[#705466]">
      <span>{total} سجلًا</span>
      <div className="flex gap-2">
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className={ghostBtn}>السابق</button>
        <span className="px-2 py-2">{page} / {pages}</span>
        <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className={ghostBtn}>التالي</button>
      </div>
    </div>
  );
}

type SuperAdminSectionsProps = Parameters<typeof SuperAdminSections>[0];
