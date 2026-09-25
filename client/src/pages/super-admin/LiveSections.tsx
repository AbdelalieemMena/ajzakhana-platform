// The operator sections that read live data: rooms, subscriptions, analytics,
// activity and support.
//
// Each one previously rendered the same placeholder, whose text promises the
// operator that this panel "only shows what comes from the database and will
// not be filled with sample numbers". model.ts still holds sample arrays for
// every one of these screens; none of them is imported here, and none should
// be. A wrong number in an operator panel is worse than an empty one, because
// an empty panel is obviously empty.
import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { AdminCard, AdminTable, EmptyState, EmptyStateProps, KpiCard, SectionTitle, StatusBadge, fieldClass, ghostBtn, primaryBtn } from "./widgets";
import { formatCount, formatEgp } from "./model";
import {
  describeAuditAction,
  describeAuditTarget,
  EXPIRY_WARNING_DAYS,
  isExpiringSoon,
  shortDate,
  sparkHeight,
  SPARK_MAX_PX,
  TICKET_STATUS_LABELS,
  TICKET_STATUS_ORDER,
  ticketStatusTone,
  timeAgo,
  type TicketStatusKey,
} from "@shared/adminActivity";
import { Flame, HeartHandshake, Users } from "lucide-react";

function Page({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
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

/**
 * One shape for "the query failed" across every section.
 *
 * A failed read must never render as zero. The operator cannot tell a real
 * zero from a broken query, and acting on a false zero — "nobody subscribed
 * this month" — is the expensive mistake this panel exists to prevent.
 */
function QueryState({ isLoading, isError, isEmpty, empty }: {
  isLoading: boolean;
  isError: boolean;
  isEmpty: boolean;
  empty: EmptyStateProps;
}) {
  if (isLoading) return <EmptyState title="جارٍ القراءة من القاعدة…" text="لحظة واحدة." />;
  if (isError) return <EmptyState title="تعذّر تحميل هذا القسم" text="العطل عندنا، لا في بياناتك. لا نعرض صفرًا بدل رقم لم نقرأه." />;
  if (isEmpty) return <EmptyState {...empty} />;
  return null;
}

// ---------------------------------------------------------------------------
// غرف المذاكرة
// ---------------------------------------------------------------------------

export function RoomsSection({ search }: { search: string }) {
  const overview = trpc.business.admin.roomsOverview.useQuery();
  const [filter, setFilter] = useState("");
  const query = (filter || search).trim().toLowerCase();
  const rooms = overview.data?.rooms ?? [];
  const filtered = useMemo(
    () => rooms.filter((room) => `${room.title} ${room.ownerName ?? ""} ${room.ownerEmail ?? ""}`.toLowerCase().includes(query)),
    [rooms, query]
  );

  const state = (
    <QueryState
      isLoading={overview.isLoading}
      isError={overview.isError}
      isEmpty={!rooms.length}
      empty={{ title: "لا غرف في القاعدة بعد", text: "تظهر الغرف هنا بعد أن ينشئ الطلاب أول مساحة مذاكرة." }}
    />
  );

  return (
    <Page title="غرف المذاكرة" sub="الغرف الحيّة من القاعدة. الغرف نفسها تُدار من تطبيق الطالب؛ هذه قراءة تشغيلية.">
      {!overview.isLoading && !overview.isError ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <KpiCard label="إجمالي الغرف" value={formatCount(overview.data?.total ?? 0)} compare="كل الغرف المنشأة" icon={<Users className="h-4 w-4" />} />
          <KpiCard label="غرف نشطة" value={formatCount(overview.data?.active ?? 0)} compare="غير مؤرشفة" icon={<Flame className="h-4 w-4" />} />
        </div>
      ) : null}
      <AdminCard>
        <SectionTitle title="كل الغرف" />
        <input
          className={`${fieldClass} mb-4`}
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="ابحث باسم الغرفة أو صاحبها"
          aria-label="ابحث في الغرف"
        />
        {state ?? (
          <AdminTable
            headers={["الغرفة", "صاحبها", "الأعضاء", "جلسات الأسبوع", "آخر نشاط", "الحالة"]}
            empty="لا غرفة مطابقة للبحث."
            rows={filtered.map((room) => [
              <span className="font-bold">{room.title}</span>,
              <div>
                <p>{room.ownerName || "بدون اسم"}</p>
                <p className="text-xs text-[#705466]" dir="ltr">{room.ownerEmail || "—"}</p>
              </div>,
              formatCount(room.memberCount),
              formatCount(room.sessionsThisWeek),
              room.lastActivityAt ? shortDate(room.lastActivityAt) : "—",
              <StatusBadge label={room.isActive ? "نشطة" : "مؤرشفة"} tone={room.isActive ? "success" : "neutral"} />,
            ])}
          />
        )}
      </AdminCard>
    </Page>
  );
}

// ---------------------------------------------------------------------------
// الاشتراكات
// ---------------------------------------------------------------------------

export function SubscriptionsSection() {
  const overview = trpc.business.admin.subscriptionsOverview.useQuery();
  const rows = overview.data?.rows ?? [];
  const buckets = overview.data?.buckets;

  return (
    <Page title="الاشتراكات" sub={`الوصول الساري، الأقرب انتهاءً أولًا. المظلّل ينتهي خلال ${EXPIRY_WARNING_DAYS} يومًا.`}>
      {!overview.isLoading && !overview.isError ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <KpiCard label="فردي شهري" value={formatCount(buckets?.individualMonthly ?? 0)} compare="اشتراك ساري" icon={<Users className="h-4 w-4" />} />
          <KpiCard label="فردي سنوي" value={formatCount(buckets?.individualYearly ?? 0)} compare="اشتراك ساري" icon={<Users className="h-4 w-4" />} />
          <KpiCard label="دائرة شهري" value={formatCount(buckets?.orgMonthly ?? 0)} compare="حتى 5 مقاعد" icon={<Users className="h-4 w-4" />} />
          <KpiCard label="دائرة سنوي" value={formatCount(buckets?.orgYearly ?? 0)} compare="حتى 5 مقاعد" icon={<Users className="h-4 w-4" />} />
          {/* A grant carries no plan, so counting it among paid subscriptions
              would overstate revenue-bearing accounts. It gets its own tile. */}
          <KpiCard label="منح أجزخانة" value={formatCount(buckets?.grants ?? 0)} compare="وصول بلا باقة" icon={<HeartHandshake className="h-4 w-4" />} />
        </div>
      ) : null}
      <AdminCard>
        <SectionTitle title="الوصول الساري" />
        <QueryState
          isLoading={overview.isLoading}
          isError={overview.isError}
          isEmpty={!rows.length}
          empty={{ title: "لا وصول ساري الآن", text: "بعد أول تحويل مؤكد أو منحة سيظهر الاشتراك هنا." }}
        />
        {rows.length ? (
          <AdminTable
            headers={["المستخدم", "الباقة", "البداية", "الانتهاء", "المتبقي"]}
            rows={rows.map((row) => [
              <div>
                <p>{row.userName || "بدون اسم"}</p>
                <p className="text-xs text-[#705466]" dir="ltr">{row.userEmail || "—"}</p>
              </div>,
              <div>
                <p>{row.planName}</p>
                <p className="text-xs text-[#705466]">{row.source === "grant" ? "منحة" : row.source === "org" ? "مقعد دائرة" : "مدفوع"}</p>
              </div>,
              shortDate(row.startsAt),
              shortDate(row.expiresAt),
              <span className={isExpiringSoon(row.daysRemaining) ? "font-bold text-[#A33B45]" : ""}>
                {row.daysRemaining} يومًا
              </span>,
            ])}
            rowClassName={(index) => (isExpiringSoon(rows[index]?.daysRemaining ?? 999) ? "bg-amber-50" : "")}
          />
        ) : null}
      </AdminCard>
    </Page>
  );
}

// ---------------------------------------------------------------------------
// التحليلات
// ---------------------------------------------------------------------------

function SeriesTable({
  title,
  kicker,
  points,
  showCumulative,
}: {
  title: string;
  kicker: string;
  points: Array<{ date: string; count: number; cumulative?: number }>;
  showCumulative?: boolean;
}) {
  const max = points.reduce((highest, point) => Math.max(highest, point.count), 0);
  // Newest first: the operator's question is almost always "what happened
  // today", not "what happened thirty days ago".
  const ordered = [...points].reverse();
  return (
    <AdminCard>
      <SectionTitle kicker={kicker} title={title} />
      <AdminTable
        headers={showCumulative ? ["اليوم", "العدد", "التراكمي", ""] : ["اليوم", "العدد", ""]}
        empty="لا بيانات في هذه النافذة."
        rows={ordered.map((point) => {
          const cells = [
            <span dir="ltr" className="font-mono text-xs">{point.date}</span>,
            formatCount(point.count),
          ];
          if (showCumulative) cells.push(formatCount(point.cumulative ?? 0));
          cells.push(
            // A plain div bar: no chart library, and none needed for 30 rows.
            <span className="flex h-8 items-end" aria-hidden="true">
              <span
                className="block w-8 rounded-t bg-[#371931]/70"
                style={{ height: `${sparkHeight(point.count, max)}px`, maxHeight: `${SPARK_MAX_PX}px` }}
              />
            </span>
          );
          return cells;
        })}
      />
    </AdminCard>
  );
}

export function AnalyticsSection() {
  const [days, setDays] = useState(30);
  const analytics = trpc.business.admin.analytics.useQuery({ days });

  if (analytics.isLoading || analytics.isError) {
    return (
      <Page title="التحليلات" sub="من قاعدة البيانات مباشرة. لا خدمة تحليلات خارجية (NFR-CST-01).">
        <AdminCard>
          <QueryState isLoading={analytics.isLoading} isError={analytics.isError} isEmpty={false} empty={{ title: "", text: "" }} />
        </AdminCard>
      </Page>
    );
  }

  const data = analytics.data;
  return (
    <Page title="التحليلات" sub="من قاعدة البيانات مباشرة. لا خدمة تحليلات خارجية (NFR-CST-01).">
      <div className="flex flex-wrap gap-2">
        {[7, 30, 90].map((option) => (
          <button key={option} type="button" onClick={() => setDays(option)} className={days === option ? primaryBtn : ghostBtn}>
            آخر {option} يومًا
          </button>
        ))}
      </div>
      <SeriesTable kicker="المستخدمون" title="تسجيلات جديدة" points={data?.signups ?? []} showCumulative />
      <SeriesTable kicker="المذاكرة" title="جلسات التركيز المكتملة" points={data?.focus ?? []} />
      <SeriesTable kicker="الإيقاع" title="أيام الإيقاع المكتمل" points={data?.rhythm ?? []} />
      <AdminCard>
        <p className="text-sm leading-7 text-[#705466]">
          يوم الإيقاع المكتمل = مستخدم سجّل جلسة تركيز <strong>و</strong> عبادة في نفس اليوم بتوقيت القاهرة —
          نفس تعريف النجم القطبي في معايير النجاح، لا تعريفًا ثانيًا.
        </p>
      </AdminCard>
    </Page>
  );
}

// ---------------------------------------------------------------------------
// سجل الأنشطة
// ---------------------------------------------------------------------------

export function ActivitySection() {
  const log = trpc.business.admin.activityLog.useQuery({ limit: 100 });
  const entries = log.data ?? [];

  return (
    <Page title="سجل الأنشطة" sub="ما فعله فريق التشغيل: تحويلات، منح، باقات، وتذاكر دعم.">
      <AdminCard>
        <QueryState
          isLoading={log.isLoading}
          isError={log.isError}
          isEmpty={!entries.length}
          empty={{ title: "لا أنشطة بعد", text: "تأكيد التحويلات والمنح وحلّ التذاكر يظهر هنا من سجل التدقيق." }}
        />
        <ol className="space-y-1">
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-start gap-3 rounded-xl px-2 py-3 odd:bg-[#FAF7F8]">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#ead9dd] text-xs font-bold text-[#371931]">
                {(entry.adminName?.trim()[0] ?? "؟").toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-6 text-[#371931]">
                  <strong>{entry.adminName || entry.adminEmail || "مشرف محذوف"}</strong>{" "}
                  {describeAuditAction(entry.action)}{" "}
                  <span className="text-[#705466]">{describeAuditTarget(entry.targetType, entry.targetId)}</span>
                </p>
                <p className="mt-0.5 text-xs text-[#705466]">
                  {timeAgo(entry.createdAt)} · {new Date(entry.createdAt).toLocaleString("ar-EG")}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </AdminCard>
    </Page>
  );
}

// ---------------------------------------------------------------------------
// الدعم والشكاوى
// ---------------------------------------------------------------------------

type AdminTicket = {
  id: number;
  subject: string;
  body: string;
  status: string;
  adminNote: string | null;
  createdAt: Date | string;
  userName: string | null;
  userEmail: string | null;
};

export function SupportSection() {
  const [status, setStatus] = useState<TicketStatusKey>("open");
  const [open, setOpen] = useState<AdminTicket | null>(null);
  const [note, setNote] = useState("");
  const utils = trpc.useUtils();
  const counts = trpc.business.admin.ticketCounts.useQuery();
  const tickets = trpc.business.admin.listTickets.useQuery({ status });
  const resolve = trpc.business.admin.resolveTicket.useMutation({
    onSuccess: () => {
      toast.success("حُدّثت التذكرة");
      setOpen(null);
      setNote("");
      void utils.business.admin.listTickets.invalidate();
      void utils.business.admin.ticketCounts.invalidate();
      // The resolution writes an audit entry, so the feed is now stale.
      void utils.business.admin.activityLog.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const rows = (tickets.data ?? []) as AdminTicket[];

  return (
    <Page title="الدعم والشكاوى" sub="صندوق تذاكر داخل القاعدة. لا بريد ولا خدمة دعم خارجية (NFR-CST-01).">
      <div className="flex flex-wrap gap-2">
        {TICKET_STATUS_ORDER.map((key) => (
          <button key={key} type="button" onClick={() => setStatus(key)} className={status === key ? primaryBtn : ghostBtn}>
            {TICKET_STATUS_LABELS[key]} ({formatCount(counts.data?.[key] ?? 0)})
          </button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <AdminCard>
          <SectionTitle title={`تذاكر ${TICKET_STATUS_LABELS[status]}`} />
          <QueryState
            isLoading={tickets.isLoading}
            isError={tickets.isError}
            isEmpty={!rows.length}
            empty={{ title: "لا تذاكر في هذا التبويب", text: "يفتح الطالب تذكرة من زر «تواصل معنا» داخل التطبيق." }}
          />
          {rows.length ? (
            <AdminTable
              headers={["#", "الطالب", "الموضوع", "أُرسلت", "الحالة", ""]}
              rows={rows.map((ticket) => [
                <span dir="ltr" className="font-mono text-xs">{ticket.id}</span>,
                <div>
                  <p>{ticket.userName || "بدون اسم"}</p>
                  <p className="text-xs text-[#705466]" dir="ltr">{ticket.userEmail || "—"}</p>
                </div>,
                <span className="line-clamp-1">{ticket.subject}</span>,
                timeAgo(ticket.createdAt),
                <StatusBadge label={TICKET_STATUS_LABELS[ticket.status as TicketStatusKey] ?? ticket.status} tone={ticketStatusTone(ticket.status)} />,
                <button type="button" onClick={() => { setOpen(ticket); setNote(ticket.adminNote ?? ""); }} className="text-xs font-bold">عرض</button>,
              ])}
            />
          ) : null}
        </AdminCard>

        <AdminCard>
          {open ? (
            <>
              <SectionTitle kicker={`تذكرة ${open.id} · ${open.userName || open.userEmail || "طالب"}`} title={open.subject} />
              <p className="whitespace-pre-wrap rounded-xl bg-[#FAF7F8] p-3 text-sm leading-7 text-[#371931]">{open.body}</p>
              <label className="mt-4 block text-xs font-bold text-[#705466]">
                ملاحظة المشرف
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={4}
                  className={`${fieldClass} mt-2`}
                  placeholder="ما الذي فُعل في هذه الشكوى؟"
                />
              </label>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={resolve.isPending}
                  onClick={() => resolve.mutate({ id: open.id, status: "resolved", adminNote: note || null })}
                  className={primaryBtn}
                >
                  حلّ التذكرة
                </button>
                {open.status === "open" ? (
                  <button
                    type="button"
                    disabled={resolve.isPending}
                    onClick={() => resolve.mutate({ id: open.id, status: "in_review", adminNote: note || null })}
                    className={ghostBtn}
                  >
                    تحت المراجعة
                  </button>
                ) : null}
                <button type="button" onClick={() => setOpen(null)} className={ghostBtn}>إغلاق</button>
              </div>
              <p className="mt-3 text-[11px] leading-5 text-[#705466]">
                لا يصل الطالب إشعار بهذا. يقرأ ملاحظتك عند فتح «تواصل معنا»، أو راسله على رقم الدعم.
              </p>
            </>
          ) : (
            <EmptyState title="اختر تذكرة" text="اضغط «عرض» بجانب أي تذكرة لقراءتها كاملة والردّ عليها." />
          )}
        </AdminCard>
      </div>
    </Page>
  );
}

