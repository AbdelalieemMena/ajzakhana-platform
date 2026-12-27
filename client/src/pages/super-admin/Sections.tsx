import React, { useState, type ReactNode } from "react";
import type { SuperAdminSection } from "@shared/superAdmin";
import { formatEgp } from "./model";
import { AdminCard, AdminTable, EmptyState, Field, InitialsAvatar, SectionTitle, StatusBadge, fieldClass, ghostBtn, primaryBtn } from "./widgets";
import { trpc } from "@/lib/trpc";
import { ActivitySection, AnalyticsSection, RoomsSection, SubscriptionsSection, SupportSection } from "./LiveSections";

export default function SuperAdminSections({
  section,
  search,
  liveUsers,
  liveOrders,
  livePlans,
  onReviewOrder,
  onGrant,
}: {
  section: SuperAdminSection;
  search: string;
  liveUsers: Array<{ id: number; name: string | null; email: string | null; role: string; lastSignedIn: Date | string; access?: { active?: boolean; plan?: { name?: string } | null } | null }>;
  liveOrders: Array<{ id: number; user?: { name?: string | null; email?: string | null } | null; plan?: { name?: string | null } | null; amountCents: number; transferReference: string; status: string; provider?: string; createdAt?: Date | string }>;
  livePlans: Array<{ id: number; name: string; slug: string; priceCents: number; durationDays: number; isActive: boolean }>;
  onReviewOrder: (id: number, decision: "confirmed" | "rejected") => void;
  onGrant: (userId: number) => void;
}) {
  const query = search.trim();
  if (section === "users") return <UsersSection users={liveUsers} query={query} onGrant={onGrant} />;
  if (section === "payments") return <PaymentsSection orders={liveOrders} query={query} onReviewOrder={onReviewOrder} />;
  if (section === "plans") return <PlansSection plans={livePlans} />;
  if (section === "subscriptions") return <SubscriptionsSection />;
  if (section === "analytics") return <AnalyticsSection />;
  if (section === "tools") return <ComingSoonPage title="الأدوات المجانية" sub="استخدام المؤقت والورد سيظهر هنا بعد تجميع كافٍ." />;
  if (section === "content" || section === "subjects" || section === "sources") return <ComingSoonPage title="المحتوى والمواد والمصادر" sub="أداء المحتوى التشغيلي غير مربوط بعد." />;
  if (section === "rooms") return <RoomsSection search={query} />;
  if (section === "reports") return <ReportsSection />;
  if (section === "notifications") return <ComingSoonPage title="الإشعارات" sub="لا يوجد مزوّد إرسال بعد. لا نعرض جدولة وهمية." />;
  if (section === "support") return <SupportSection />;
  if (section === "admins") return <AdminsSection users={liveUsers} />;
  if (section === "activity") return <ActivitySection />;
  if (section === "settings") return <SettingsSection />;
  if (section === "devices") return <ComingSoonPage title="إدارة الأجهزة" sub="جلسات الأجهزة غير مخزّنة كمصدر تشغيل بعد." />;
  if (section === "system") return <ComingSoonPage title="حالة النظام" sub="مؤشرات الصحة ستأتي من المراقبة، لا من أرقام تجريبية." />;
  return null;
}

function UsersSection({ users, query, onGrant }: { users: SuperAdminSectionsProps["liveUsers"]; query: string; onGrant: (id: number) => void }) {
  const [page, setPage] = useState(1);
  const [resetResult, setResetResult] = useState<{ resetUrl: string; expiresAt: Date | string; email: string | null; name: string | null } | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const issueReset = trpc.business.admin.issuePasswordResetLink.useMutation({
    onSuccess: (data) => {
      setResetError(null);
      setCopied(false);
      setResetResult({
        resetUrl: data.resetUrl,
        expiresAt: data.expiresAt,
        email: data.user.email,
        name: data.user.name,
      });
    },
    onError: (error) => {
      setResetResult(null);
      setResetError(error.message || "تعذّر إنشاء رابط الاسترجاع الآن.");
    },
  });

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const filtered = users.filter((user) => `${user.name ?? ""} ${user.email ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  const slice = filtered.slice((page - 1) * 8, page * 8);
  return (
    <Page title="المستخدمون" sub="حسابات المنصة، آخر دخول، وحالة وصول الغرف.">
      {resetError ? (
        <div role="alert" className="rounded-2xl border border-[#A33B45]/25 bg-[#A33B45]/10 px-4 py-3 text-xs font-bold text-[#8a2f38]">
          {resetError}
        </div>
      ) : null}

      {resetResult ? (
        <AdminCard>
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#371931]">
                رابط استرجاع مؤقت لـ {resetResult.name || resetResult.email || "المستخدم"}
              </p>
              <button
                type="button"
                onClick={() => setResetResult(null)}
                className="text-xs font-bold text-[#705466] hover:text-[#371931]"
              >
                إغلاق
              </button>
            </div>
            <p className="text-xs leading-6 text-[#705466]">
              صالح لمرة واحدة لمدة ١٥ دقيقة (مُسجَّل في سجل التدقيق). أرسله لصاحب الحساب فقط بعد التأكد من هويته.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                readOnly
                dir="ltr"
                value={resetResult.resetUrl}
                className={`${fieldClass} flex-1 min-w-[220px] font-mono text-xs`}
                onFocus={(event) => event.currentTarget.select()}
              />
              <button type="button" onClick={() => void copyLink(resetResult.resetUrl)} className={primaryBtn}>
                {copied ? "تم النسخ ✓" : "نسخ الرابط"}
              </button>
            </div>
          </div>
        </AdminCard>
      ) : null}

      <AdminCard>
        <AdminTable
          headers={["المستخدم", "البريد", "آخر دخول", "الدور", "الوصول", "إجراء"]}
          empty="لا يوجد مستخدم مطابق للبحث."
          rows={slice.map((user) => [
            <div className="flex items-center gap-2"><InitialsAvatar name={user.name} /><span>{user.name || "بدون اسم"}</span></div>,
            <span dir="ltr" className="text-xs">{user.email || "—"}</span>,
            new Date(user.lastSignedIn).toLocaleString("ar-EG"),
            user.role === "admin" ? "مشرف" : "طالب",
            user.access?.active ? <StatusBadge label={user.access.plan?.name || "منحة"} tone="success" /> : <StatusBadge label="بدون وصول" tone="neutral" />,
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => onGrant(user.id)} className="text-xs font-bold text-[#371931] hover:underline">منح وصول</button>
              <button
                type="button"
                disabled={issueReset.isPending}
                onClick={() => issueReset.mutate({ userId: user.id })}
                className="text-xs font-bold text-[#6b5027] hover:underline disabled:opacity-50"
              >
                رابط استرجاع
              </button>
            </div>,
          ])}
        />
        <Pager page={page} total={filtered.length} onPage={setPage} />
      </AdminCard>
    </Page>
  );
}

function PaymentsSection({ orders, query, onReviewOrder }: { orders: SuperAdminSectionsProps["liveOrders"]; query: string; onReviewOrder: SuperAdminSectionsProps["onReviewOrder"] }) {
  const [status, setStatus] = useState("قيد المراجعة");
  const mapped = {
    "قيد المراجعة": "pending",
    "ناجحة": "confirmed",
    "مرفوضة": "rejected",
  } as const;
  const liveRows = orders.filter((order) => {
    const haystack = `${order.user?.name ?? ""} ${order.user?.email ?? ""} ${order.transferReference}`.toLowerCase();
    if (query && !haystack.includes(query.toLowerCase())) return false;
    if (status === "الكل") return true;
    return order.status === mapped[status as keyof typeof mapped];
  });
  const providerLabel = (provider?: string) =>
    provider === "vodafone_cash" ? "فودافون كاش" : provider === "instapay" ? "InstaPay" : provider || "—";
  return (
    <Page title="المدفوعات والتحويلات" sub="الناس اللي أبلغت عن تحويل InstaPay أو فودافون كاش. التفعيل بعد مراجعتك.">
      <div className="mb-4 flex flex-wrap gap-2">
        {["قيد المراجعة", "الكل", "ناجحة", "مرفوضة"].map((item) => (
          <button key={item} type="button" onClick={() => setStatus(item)} className={status === item ? primaryBtn : ghostBtn}>{item}</button>
        ))}
      </div>
      <AdminCard>
        {liveRows.length ? (
          <AdminTable
            headers={["رقم العملية", "الشخص", "الباقة", "المبلغ", "الوسيلة", "الحالة", "التاريخ", "إجراء"]}
            rows={liveRows.map((order) => [
              <span dir="ltr">{order.transferReference}</span>,
              <div>
                <p>{order.user?.name || order.user?.email || "—"}</p>
                <p className="text-xs text-[#705466]" dir="ltr">{order.user?.email || "—"}</p>
              </div>,
              order.plan?.name || "—",
              formatEgp(order.amountCents / 100),
              providerLabel(order.provider),
              order.status === "pending" ? <StatusBadge label="قيد المراجعة" tone="warning" /> : order.status === "confirmed" ? <StatusBadge label="مؤكد" tone="success" /> : <StatusBadge label="مرفوض" tone="danger" />,
              order.createdAt ? new Date(order.createdAt).toLocaleString("ar-EG") : "—",
              order.status === "pending" ? (
                <div className="flex gap-2">
                  <button type="button" onClick={() => onReviewOrder(order.id, "confirmed")} className={primaryBtn}>تأكيد</button>
                  <button type="button" onClick={() => onReviewOrder(order.id, "rejected")} className={ghostBtn}>رفض</button>
                </div>
              ) : "—",
            ])}
          />
        ) : (
          <EmptyState
            title={status === "قيد المراجعة" ? "لا تحويلات بانتظار المراجعة" : "لا تحويلات في هذا المرشح"}
            text="تظهر الأسماء هنا بعد ما الطالب يرسل رقم العملية من صفحة الباقات."
          />
        )}
      </AdminCard>
    </Page>
  );
}

function PlansSection({ plans }: { plans: SuperAdminSectionsProps["livePlans"] }) {
  return (
    <Page title="الخطط والباقات" sub="فردي 40/400 ودائرة حتى خمسة 180/1800.">
      {plans.length ? (
        <div className="grid auto-rows-fr gap-4 md:grid-cols-2">
          {plans.map((plan) => (
            <AdminCard key={plan.id}>
              <p className="text-xs font-bold text-[#9b7b3d]">{plan.slug}</p>
              <h3 className="mt-1 text-2xl">{plan.name}</h3>
              <p className="mt-2 text-sm text-[#705466]">{formatEgp(plan.priceCents / 100)} · {plan.durationDays} يومًا</p>
              <div className="mt-4"><StatusBadge label={plan.isActive ? "مفعّلة" : "متوقفة"} tone={plan.isActive ? "success" : "neutral"} /></div>
            </AdminCard>
          ))}
        </div>
      ) : (
        <EmptyState title="لا باقات في القاعدة بعد" text="تُزرع الباقات الافتراضية عند أول زيارة لصفحة الأسعار، دون الكتابة فوق تعديلاتك." />
      )}
    </Page>
  );
}


function ComingSoonPage({ title, sub }: { title: string; sub: string }) {
  return (
    <Page title={title} sub={sub}>
      <EmptyState title="لا بيانات تشغيلية هنا بعد" text="نعرض فقط ما يأتي من القاعدة. هذا القسم ينتظر مصدرًا حيًا ولن نملأه بأرقام تجريبية." />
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


function AdminsSection({ users }: { users: SuperAdminSectionsProps["liveUsers"] }) {
  const utils = trpc.useUtils();
  const [selectedUserId, setSelectedUserId] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const setRole = trpc.business.admin.setAdminRole.useMutation({
    onSuccess: async (_result, variables) => {
      setErrorMessage(null);
      setStatusMessage(
        variables.makeAdmin
          ? "تمت ترقية المستخدم إلى مشرف."
          : "تم سحب صلاحية الإشراف من المستخدم."
      );
      setSelectedUserId("");
      await utils.business.admin.overview.invalidate();
      await utils.business.admin.users.invalidate();
    },
    onError: (error) => {
      setStatusMessage(null);
      setErrorMessage(error.message || "تعذر تعديل الدور الآن.");
    },
  });

  const admins = users.filter((user) => user.role === "admin");
  const candidates = users.filter((user) => user.role !== "admin");

  return (
    <Page title="إدارة المشرفين" sub="المالك فقط يضيف أو يسحب دور مشرف. كل عملية تُسجّل في سجل التدقيق.">
      <AdminCard>
        <SectionTitle kicker="صلاحية المالك" title="ترقية مستخدم إلى مشرف" />
        <div className="flex flex-wrap items-end gap-3">
          <Field label="اختر مستخدمًا">
            <select
              className={fieldClass}
              value={selectedUserId}
              onChange={(event) => setSelectedUserId(event.target.value)}
            >
              <option value="">اختر من القائمة…</option>
              {candidates.map((user) => (
                <option key={user.id} value={user.id}>
                  {(user.name || "بدون اسم") + (user.email ? ` — ${user.email}` : "")}
                </option>
              ))}
            </select>
          </Field>
          <button
            type="button"
            className={primaryBtn}
            disabled={!selectedUserId || setRole.isPending}
            onClick={() => {
              const id = Number(selectedUserId);
              if (Number.isInteger(id) && id > 0) {
                setRole.mutate({ userId: id, makeAdmin: true });
              }
            }}
          >
            {setRole.isPending ? "جارٍ التحديث…" : "ترقية إلى مشرف"}
          </button>
        </div>
        {statusMessage ? <p className="mt-3 text-xs font-bold text-[#2F6B4F]">{statusMessage}</p> : null}
        {errorMessage ? <p className="mt-3 text-xs font-bold text-red-700">{errorMessage}</p> : null}
      </AdminCard>

      <AdminCard>
        <SectionTitle title="المشرفون الحاليون" />
        {admins.length ? (
          <AdminTable
            headers={["الاسم", "البريد", "الدور", "إجراء"]}
            rows={admins.map((user) => [
              user.name || "—",
              user.email || "—",
              "مشرف",
              <button
                key={user.id}
                type="button"
                disabled={setRole.isPending}
                onClick={() => setRole.mutate({ userId: user.id, makeAdmin: false })}
                className="rounded-lg border border-[#A33B45]/40 px-3 py-1.5 text-xs font-bold text-[#A33B45] transition hover:bg-[#A33B45]/10 disabled:opacity-50"
              >
                سحب الصلاحية
              </button>,
            ])}
          />
        ) : <EmptyState title="لا مشرفون ظاهرون في هذه الجلسة" text="بعد تسجيل سوبر أدمن ستظهر الأسماء هنا." />}
      </AdminCard>
    </Page>
  );
}


const PAYMENT_PROVIDER_LABELS: Record<string, string> = {
  instapay: "InstaPay",
  vodafone_cash: "فودافون كاش",
  support_contact: "رقم الدعم والواتساب",
};

// FR-SUB-04 / FR-ADM-05: the transfer identifiers are edited here and read from
// the database. No number is written in the source of this screen.
function PaymentIdentifierRow({
  method,
  enabledLabel,
  onSaved,
}: {
  method: { provider: string; displayName: string; accountNumber: string; isEnabled: boolean; notes?: string | null };
  enabledLabel: string;
  onSaved: () => void;
}) {
  const [accountNumber, setAccountNumber] = useState(method.accountNumber);
  const [isEnabled, setIsEnabled] = useState(method.isEnabled);
  const save = trpc.business.admin.savePaymentMethod.useMutation({
    onSuccess: () => onSaved(),
  });
  return (
    <div className="grid items-end gap-3 md:grid-cols-[1fr_auto_auto]">
      <Field label={PAYMENT_PROVIDER_LABELS[method.provider] ?? method.displayName}>
        <input
          className={fieldClass}
          dir="ltr"
          value={accountNumber}
          placeholder="رقم التحويل"
          onChange={(event) => setAccountNumber(event.target.value)}
        />
      </Field>
      <label className="flex items-center gap-2 pb-2 text-xs font-bold text-[#705466]">
        <input type="checkbox" checked={isEnabled} onChange={(event) => setIsEnabled(event.target.checked)} />
        {enabledLabel}
      </label>
      <button
        type="button"
        className={primaryBtn}
        disabled={save.isPending}
        onClick={() =>
          save.mutate({
            provider: method.provider as "instapay" | "vodafone_cash" | "support_contact",
            displayName: method.displayName,
            accountNumber: accountNumber.trim(),
            isEnabled,
            notes: method.notes ?? null,
          })
        }
      >
        {save.isPending ? "جارٍ الحفظ…" : "حفظ"}
      </button>
      {save.error ? <p className="text-xs text-red-700 md:col-span-3">{save.error.message}</p> : null}
    </div>
  );
}

function SettingsSection() {
  const overview = trpc.business.admin.overview.useQuery();
  const utils = trpc.useUtils();
  const allMethods = overview.data?.paymentMethods ?? [];
  const methods = allMethods.filter((method) => method.provider !== "support_contact");
  const contacts = allMethods.filter((method) => method.provider === "support_contact");
  const refresh = () => {
    void utils.business.admin.overview.invalidate();
    void utils.business.catalog.invalidate();
    void utils.business.supportContact.invalidate();
  };
  return (
    <Page title="إعدادات المنصة" sub="هوية التشغيل، فترة السماح، وأرقام التحويل.">
      <AdminCard>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="اسم المنصة"><input className={fieldClass} defaultValue="أجزخانة" /></Field>
          <Field label="تفعيل الغرف"><input className={fieldClass} defaultValue="1 نوفمبر 2026" /></Field>
        </div>
      </AdminCard>
      <AdminCard>
        <SectionTitle kicker="ما يظهر للطالب في صفحة الباقات" title="أرقام التحويل" />
        {overview.isError ? <EmptyState title="تعذر تحميل أرقام التحويل" text="الصلاحية أو قاعدة البيانات." /> : null}
        {!overview.isError && !methods.length ? <EmptyState title="لا وسيلة تحويل بعد" text="بعد تشغيل الترحيل ستظهر إنستا باي وفودافون كاش هنا." /> : null}
        <div className="space-y-5">
          {methods.map((method) => (
            <PaymentIdentifierRow key={method.provider} method={method} enabledLabel="مفعّل للطلاب" onSaved={refresh} />
          ))}
        </div>
        <p className="mt-4 text-sm leading-7 text-[#705466]">إيقاف وسيلة يخفيها عن الطلاب فورًا. لا يمكن تفعيل وسيلة بلا رقم.</p>
      </AdminCard>
      <AdminCard>
        <SectionTitle kicker="طريق التواصل حين يتعطّل شيء" title="رقم الدعم" />
        {!overview.isError && !contacts.length ? <EmptyState title="لا رقم دعم بعد" text="بعد تشغيل الترحيل سيظهر رقم الدعم هنا." /> : null}
        <div className="space-y-5">
          {contacts.map((method) => (
            <PaymentIdentifierRow key={method.provider} method={method} enabledLabel="ظاهر للطلاب" onSaved={refresh} />
          ))}
        </div>
        <p className="mt-4 text-sm leading-7 text-[#705466]">رقم دولي بصيغة واتساب بلا علامة + (مثال: 20 ثم الرقم بلا صفره الأول). ليس رقم تحويل، ولا يظهر بين وسائل الدفع.</p>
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
