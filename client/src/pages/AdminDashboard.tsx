import React, { FormEvent, useState } from "react";
import { useLocation, useRoute } from "wouter";
import { LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { cmsApi } from "@/lib/cmsApi";
import { canAccessAdmin } from "@shared/rootAdmin";
import { parseSuperAdminSection, type SuperAdminSection } from "@shared/superAdmin";
import AlertBell from "@/components/AlertBell";
import { ALERT_POLL_INTERVAL_MS } from "@shared/alerts";
import SuperAdminOverview from "./super-admin/Overview";
import SuperAdminSections from "./super-admin/Sections";
import SuperAdminShell from "./super-admin/SuperAdminShell";
import OperatorLogin from "./super-admin/OperatorLogin";
import { brandLogos } from "@/lib/brandAssets";
import { EmptyState, Field, LoadingGrid, fieldClass, ghostBtn, primaryBtn } from "./super-admin/widgets";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const localInput = (date: Date) => {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
};

export default function AdminDashboard() {
  const { user, loading, logout } = useAuth();
  const [, params] = useRoute("/admin/:section");
  const [, setLocation] = useLocation();
  const section = parseSuperAdminSection(params?.section);
  const overview = trpc.business.admin.overview.useQuery(undefined, { enabled: canAccessAdmin(user) });
  // FR-ADM-01: in-app polling only, at the NFR-PRF-03 floor. No push provider.
  const alerts = trpc.business.alerts.admin.useQuery(undefined, {
    enabled: canAccessAdmin(user),
    refetchInterval: ALERT_POLL_INTERVAL_MS,
    refetchOnWindowFocus: true,
  });
  // Counted in SQL rather than derived from the capped orders list.
  const dashboardKpis = trpc.business.admin.dashboardKpis.useQuery(undefined, {
    enabled: canAccessAdmin(user),
  });
  const utils = trpc.useUtils();
  const reviewOrder = trpc.business.admin.reviewOrder.useMutation({
    onSuccess: () => {
      toast.success("تم تحديث طلب الاشتراك");
      void utils.business.admin.overview.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const grantAccess = trpc.business.admin.grantAccess.useMutation({
    onSuccess: () => {
      toast.success("فُتحت الغرف بمنحة أجزخانة");
      void utils.business.admin.overview.invalidate();
      setGrantOpen(false);
    },
    onError: () => toast.error("تعذر فتح الوصول بهذه البيانات."),
  });

  const [search, setSearch] = useState("");
  const [range, setRange] = useState("آخر 30 يومًا");
  const [quickOpen, setQuickOpen] = useState(false);
  const [confirm, setConfirm] = useState<{ id: number; decision: "confirmed" | "rejected" } | null>(null);
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantUserId, setGrantUserId] = useState("");
  const [grantNote, setGrantNote] = useState("منحة أجزخانة");
  const [grantEndsAt, setGrantEndsAt] = useState(() => localInput(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)));

  const go = (next: SuperAdminSection) => {
    setLocation(next === "overview" ? "/admin" : `/admin/${next}`);
  };

  const liveUsers = overview.data?.users ?? [];
  const liveOrders = overview.data?.orders ?? [];
  const pending = overview.data?.metrics.pendingOrders ?? 0;

  const submitGrant = (event: FormEvent) => {
    event.preventDefault();
    if (!grantUserId) return toast.error("اختر مستخدمًا أولًا");
    grantAccess.mutate({
      userId: Number(grantUserId),
      planId: null,
      startsAt: new Date(),
      expiresAt: new Date(grantEndsAt),
      note: grantNote || null,
      source: "grant",
    });
  };

  const quickAction = (action: string) => {
    setQuickOpen(false);
    if (action === "review") return go("payments");
    if (action === "user" || action === "grant") {
      setGrantOpen(true);
      return;
    }
    if (action === "plan") return go("plans");
    if (action === "subject" || action === "content") return go("content");
    if (action === "notify") return go("notifications");
    if (action === "report") return go("reports");
    toast.success("تم فتح الوحدة المطلوبة.");
  };

  if (user && !canAccessAdmin(user)) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F6F3F5] px-4" dir="rtl">
        <section className="max-w-lg rounded-2xl border border-[#371931]/10 bg-white p-8 text-[#705466]">
          <LockKeyhole className="h-7 w-7 text-[#371931]" />
          <h1 className="mt-4 font-display text-3xl text-[#371931]">هذه المساحة لفريق التشغيل فقط</h1>
          <p className="mt-2 text-sm leading-7">لوحة سوبر أدمن لا تُفتح من حساب الطالب.</p>
          <button type="button" onClick={() => setLocation("/today")} className={`${primaryBtn} mt-5`}>العودة إلى يومك</button>
        </section>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-[#F6F3F5] px-6" dir="rtl">
        <div className="flex flex-col items-center justify-center gap-4 text-center">
          <img src={brandLogos.wordmarkLight} alt="" className="h-16 w-auto object-contain" />
          <p className="text-sm text-[#705466]">جارٍ فتح مركز التحكم…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <OperatorLogin surface="admin" />;
  }

  return (
    <>
      <SuperAdminShell
        section={section}
        onSection={go}
        search={search}
        onSearch={setSearch}
        range={range}
        onRange={setRange}
        adminName={user.name || "سوبر أدمن"}
        adminEmail={user.email || ""}
        systemLabel={pending ? `${pending} تحويل بانتظار المراجعة` : "النظام يعمل"}
        alertBell={
          <AlertBell
            scope="admin"
            viewerId={user.id}
            items={alerts.data ?? []}
            label="تحويلات جديدة بانتظار المراجعة"
            emptyLabel="لا تحويلات جديدة"
            onOpen={() => {
              void alerts.refetch();
              go("payments");
            }}
          />
        }
        onQuickAction={() => setQuickOpen(true)}
        onLogout={() => {
          void cmsApi.logout().catch(() => undefined);
          void logout().then(() => setLocation("/admin"));
        }}
        surface="admin"
      >
        {overview.isLoading ? (
          <LoadingGrid count={8} />
        ) : overview.isError ? (
          <EmptyState title="تعذر تحميل بيانات التشغيل" text="تحقق من الصلاحية أو أعد المحاولة بعد لحظات." />
        ) : section === "overview" ? (
          <SuperAdminOverview
            liveUsers={overview.data?.metrics.totalUsers ?? 0}
            liveActive7d={overview.data?.metrics.activeUsers7d ?? 0}
            liveUniversity={overview.data?.metrics.universityWeeklyActive ?? 0}
            livePending={pending}
            liveRevenueHint={(overview.data?.orders ?? []).reduce((sum, order) => sum + (order.status === "confirmed" ? order.amountCents / 100 : 0), 0)}
            liveKpis={dashboardKpis.data ?? null}
            kpisUnavailable={dashboardKpis.isError}
            liveOrders={liveOrders}
            onAction={quickAction}
            onOpenPayments={() => go("payments")}
            onReviewOrder={(id, decision) => setConfirm({ id, decision })}
          />
        ) : (
          <SuperAdminSections
            section={section}
            search={search}
            liveUsers={liveUsers}
            liveOrders={liveOrders}
            livePlans={overview.data?.plans ?? []}
            onReviewOrder={(id, decision) => setConfirm({ id, decision })}
            onGrant={(userId) => {
              setGrantUserId(String(userId));
              setGrantOpen(true);
            }}
          />
        )}
      </SuperAdminShell>

      <Dialog open={quickOpen} onOpenChange={setQuickOpen}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle>إجراء سريع</DialogTitle>
            <DialogDescription>اختر العملية التشغيلية التالية.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            {[
              ["user", "إضافة مستخدم / منحة"],
              ["plan", "إضافة باقة"],
              ["content", "إضافة محتوى"],
              ["notify", "إرسال إشعار"],
              ["review", "مراجعة تحويل"],
              ["grant", "منح وصول"],
              ["report", "إنشاء تقرير"],
            ].map(([id, label]) => (
              <button key={id} type="button" onClick={() => quickAction(id)} className={ghostBtn}>{label}</button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={grantOpen} onOpenChange={setGrantOpen}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle>منح وصول للغرف</DialogTitle>
            <DialogDescription>ما يراه الطالب: تم فتح غرف المذاكرة لك بمنحة أجزخانة.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitGrant} className="space-y-3">
            <Field label="المستخدم">
              <select required value={grantUserId} onChange={(event) => setGrantUserId(event.target.value)} className={fieldClass}>
                <option value="">اختر مستخدمًا</option>
                {liveUsers.map((item) => (
                  <option key={item.id} value={item.id}>{item.name || item.email || item.id}</option>
                ))}
              </select>
            </Field>
            <Field label="ينتهي">
              <input type="datetime-local" value={grantEndsAt} onChange={(event) => setGrantEndsAt(event.target.value)} className={fieldClass} />
            </Field>
            <Field label="سبب داخلي">
              <input value={grantNote} onChange={(event) => setGrantNote(event.target.value)} className={fieldClass} />
            </Field>
            <button type="submit" disabled={grantAccess.isPending} className={primaryBtn}>
              {grantAccess.isPending ? "جارٍ الفتح…" : "فتح الوصول"}
            </button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(confirm)} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.decision === "confirmed" ? "تأكيد التحويل وفتح الغرف؟" : "رفض هذا التحويل؟"}</AlertDialogTitle>
            <AlertDialogDescription>
              هذا إجراء تشغيلي يُسجَّل في سجل الأنشطة ولا يُلغى تلقائيًا.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2">
            <AlertDialogCancel>تراجع</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!confirm) return;
                reviewOrder.mutate({ id: confirm.id, decision: confirm.decision });
                setConfirm(null);
              }}
            >
              تأكيد
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
