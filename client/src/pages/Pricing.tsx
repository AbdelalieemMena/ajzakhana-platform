import { FormEvent, useMemo, useState } from "react";
import { ArrowLeft, Check, HeartHandshake, Sparkles, Users, Wallet } from "lucide-react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { BrandWordmark } from "@/components/BrandWordmark";
import { Calligraphy } from "@/components/Calligraphy";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import {
  grantUserCopy,
  individualPitch,
  organizationPitch,
  pricingHeadline,
  pricingSubhead,
  refundAfterAdminConfirmCopy,
} from "@/lib/saasCopy";
import { organizationSeatCopy } from "@shared/saasPlans";
import { useCmsPage } from "@/hooks/useCmsPage";

const money = (cents: number) =>
  `${(cents / 100).toLocaleString("ar-EG", { maximumFractionDigits: 0 })} جنيه`;

export default function Pricing() {
  const { isAuthenticated } = useAuth();
  const cms = useCmsPage("pricing");
  const [, setLocation] = useLocation();
  const catalog = trpc.business.catalog.useQuery();
  const rooms = trpc.business.access.rooms.useQuery(undefined, { enabled: isAuthenticated });
  const mine = trpc.business.checkout.mine.useQuery(undefined, { enabled: isAuthenticated });
  const org = trpc.business.organization.mine.useQuery(undefined, { enabled: isAuthenticated });
  const utils = trpc.useUtils();
  const submit = trpc.business.checkout.submit.useMutation({
    onSuccess: () => {
      toast.success("وصلنا التحويل. نراجع الرقم ونفتح لك الغرفة.");
      void utils.business.checkout.mine.invalidate();
      setTransferRef("");
    },
    onError: (error) => toast.error(error.message),
  });
  const invite = trpc.business.organization.invite.useMutation({
    onSuccess: () => {
      toast.success("انضم الرفيق إلى دائرتك.");
      setInviteEmail("");
      void utils.business.organization.mine.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [provider, setProvider] = useState<"instapay" | "vodafone_cash">("instapay");
  const [transferRef, setTransferRef] = useState("");
  const [discountCode, setDiscountCode] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");

  const plans = catalog.data?.plans ?? [];
  const selected = plans.find((plan) => plan.id === selectedPlanId) ?? plans[0];
  const method = catalog.data?.paymentMethods.find((item) => item.provider === provider);
  const individual = plans.filter((plan) => plan.kind === "individual");
  const organization = plans.filter((plan) => plan.kind === "organization");

  const submitOrder = (event: FormEvent) => {
    event.preventDefault();
    if (!isAuthenticated) {
      startLogin();
      return;
    }
    if (!selected) return toast.error("اختر باقة أولًا");
    if (transferRef.trim().length < 4) return toast.error("أدخل رقم العملية كما يظهر بعد التحويل");
    submit.mutate({
      planId: selected.id,
      provider,
      transferReference: transferRef.trim(),
      discountCode: discountCode.trim() ? discountCode.trim().toUpperCase() : undefined,
    });
  };

  const statusTone = useMemo(() => {
    if (rooms.data?.source === "grant") return grantUserCopy;
    return rooms.data?.label ?? "";
  }, [rooms.data]);

  return (
    <main dir="rtl" className="brand-canvas relative isolate min-h-screen overflow-x-clip bg-[#fff3e5] text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5]">
      <div aria-hidden className="home-glow pointer-events-none fixed inset-0 -z-10" />
      <Calligraphy variant="header" drift={24} />
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <button type="button" onClick={() => setLocation("/")} className="text-[#705466]" aria-label="أجزخانة">
          <BrandWordmark imageClassName="h-10 w-[9.5rem]" />
        </button>
        <button type="button" onClick={() => setLocation("/today")} className="inline-flex items-center gap-2 rounded-full bg-[#371931] px-4 py-2 text-sm font-bold text-[#fff3e5]">
          ادخل يومك <ArrowLeft className="h-4 w-4" />
        </button>
      </header>

      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-8 pt-4">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#371931]/12 bg-white/55 px-4 py-2 text-sm text-[#705466]">
          <Sparkles className="h-4 w-4 text-[#9b7b3d]" /> {cms.t("kicker", "الغرف من 1 نوفمبر · الباقي مجاني دائمًا")}
        </p>
        <h1 className="mt-6 max-w-3xl font-display text-4xl leading-tight sm:text-6xl">{cms.t("headline", pricingHeadline)}</h1>
        <p className="mt-5 max-w-2xl text-lg leading-9 text-[#705466]">{cms.t("subhead", pricingSubhead)}</p>
        {statusTone ? <p className="mt-4 text-sm font-bold text-[#5b334f]">{statusTone}</p> : null}
      </section>

      <section className="relative z-10 mx-auto grid max-w-6xl gap-6 px-5 pb-10 lg:grid-cols-2">
        <article className="rounded-[2.2rem] border border-[#371931]/10 bg-white/70 p-7 dark:border-white/10 dark:bg-white/[.07]">
          <p className="text-sm font-bold text-[#9b7b3d]">{cms.t("individual.kicker", individualPitch.kicker)}</p>
          <h2 className="mt-2 font-display text-4xl">{cms.t("individual.title", individualPitch.title)}</h2>
          <p className="mt-3 leading-8 text-[#705466] dark:text-[#ead9dd]">{cms.t("individual.promise", individualPitch.promise)}</p>
          <div className="mt-6 grid gap-3">
            {individual.map((plan) => (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelectedPlanId(plan.id)}
                className={`flex items-center justify-between rounded-2xl border px-4 py-4 text-right transition ${selected?.id === plan.id ? "border-[#371931] bg-[#ead9dd] dark:border-[#d4af5a] dark:bg-[#4a2643]" : "border-[#371931]/10 bg-white/40 dark:border-white/10 dark:bg-white/5"}`}
              >
                <span>
                  <strong className="block">{plan.name}</strong>
                  <small className="text-[#705466] dark:text-[#ead9dd]">{plan.description}</small>
                </span>
                <span className="font-display text-2xl">{money(plan.priceCents)}</span>
              </button>
            ))}
          </div>
        </article>
        <article className="rounded-[2.2rem] bg-[#371931] p-7 text-[#fff3e5]">
          <p className="text-sm font-bold text-[#9b7b3d]">{cms.t("org.kicker", organizationPitch.kicker)}</p>
          <h2 className="mt-2 font-display text-4xl">{cms.t("org.title", organizationPitch.title)}</h2>
          <p className="mt-3 leading-8 text-[#ead9dd]">{cms.t("org.promise", organizationPitch.promise)}</p>
          <p className="mt-4 text-sm text-[#9b7b3d]">{organizationSeatCopy()}</p>
          <div className="mt-6 grid gap-3">
            {organization.map((plan) => (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelectedPlanId(plan.id)}
                className={`flex items-center justify-between rounded-2xl border px-4 py-4 text-right transition ${selected?.id === plan.id ? "border-[#9b7b3d] bg-[#5b334f]" : "border-white/10 bg-white/5"}`}
              >
                <span>
                  <strong className="block">{plan.name}</strong>
                  <small className="text-[#ead9dd]">{plan.durationDays === 365 ? "سنة كاملة" : "شهر"} · حتى 5 مقاعد</small>
                </span>
                <span className="font-display text-2xl">{money(plan.priceCents)}</span>
              </button>
            ))}
          </div>
        </article>
      </section>

      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-16">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
          <form onSubmit={submitOrder} className="rounded-[2.2rem] border border-[#371931]/10 bg-white/75 p-7 dark:border-white/10 dark:bg-white/[.07]">
            <div className="flex items-center gap-3">
              <Wallet className="h-5 w-5 text-[#9b7b3d]" />
              <h2 className="font-display text-3xl">حوّل… ثم أتمّ الباب</h2>
            </div>
            <p className="mt-3 text-sm leading-7 text-[#705466] dark:text-[#ead9dd]">
              لا بوابة وسيطة. حوّل على إنستا باي أو فودافون كاش، انسخ رقم العملية، ونفتح الغرفة بعد المراجعة.
            </p>
            <p className="mt-3 rounded-2xl border border-[#9b7b3d]/40 bg-[#fff3e5] px-4 py-3 text-sm leading-7 text-[#5b334f] dark:bg-[#2a1525] dark:text-[#ead9dd]" role="note">
              {refundAfterAdminConfirmCopy}
            </p>
            {selected ? (
              <p className="mt-4 rounded-2xl bg-[#ead9dd] px-4 py-3 text-sm font-bold dark:bg-[#4a2643] dark:text-[#fff3e5]">
                المبلغ المستحق: {money(selected.priceCents)} · {selected.name}
              </p>
            ) : null}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {(catalog.data?.paymentMethods ?? []).map((item) => (
                <button
                  key={item.provider}
                  type="button"
                  onClick={() => setProvider(item.provider)}
                  className={`rounded-2xl border px-4 py-4 text-right ${provider === item.provider ? "border-[#371931] bg-[#ead9dd] dark:border-[#d4af5a] dark:bg-[#4a2643]" : "border-[#371931]/10 dark:border-white/15"}`}
                >
                  <strong className="block">{item.displayName}</strong>
                  <span className="mt-1 block font-mono text-sm" dir="ltr">{item.accountNumber}</span>
                </button>
              ))}
            </div>
            {method?.notes ? <p className="mt-3 text-xs text-[#705466] dark:text-[#ead9dd]">{method.notes}</p> : null}
            <label className="mt-4 block text-sm font-bold">
              رقم العملية
              <input value={transferRef} onChange={(event) => setTransferRef(event.target.value)} className="mt-2 w-full rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-3 text-[#371931] dark:border-white/15 dark:bg-[#2a1525] dark:text-[#fff3e5]" placeholder="كما يظهر في التطبيق بعد التحويل" />
            </label>
            <label className="mt-3 block text-sm font-bold">
              كود هدية (اختياري)
              <input value={discountCode} onChange={(event) => setDiscountCode(event.target.value.toUpperCase())} className="mt-2 w-full rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-3 text-[#371931] dark:border-white/15 dark:bg-[#2a1525] dark:text-[#fff3e5]" placeholder="WELCOME" />
            </label>
            <button type="submit" disabled={submit.isPending} className="mt-5 w-full rounded-full bg-[#371931] py-3.5 text-sm font-bold text-[#fff3e5]">
              {isAuthenticated ? (submit.isPending ? "جارٍ الإرسال…" : "أبلغت عن التحويل") : "سجّل الدخول ثم أبلغ عن التحويل"}
            </button>
          </form>

          <aside className="space-y-5">
            <div className="rounded-[2.2rem] bg-[#ead9dd] p-6 dark:bg-[#2a1525]">
              <h3 className="flex items-center gap-2 text-2xl"><HeartHandshake className="h-5 w-5 text-[#9b7b3d]" /> {cms.t("grant.title", "منحة أجزخانة")}</h3>
              <p className="mt-3 text-sm leading-7 text-[#705466] dark:text-[#ead9dd]">
                {cms.t("grant.text", "لو الظروف مش مناسبة للاشتراك دلوقتي، راسلنا. نفتح الغرف بمنحة أجزخانة — بهدوء، ومن غير ما نسمّي الظرف على الملأ.")}
              </p>
            </div>
            <div className="rounded-[2.2rem] border border-[#371931]/10 bg-white/70 p-6 dark:border-white/10 dark:bg-white/[.07]">
              <h3 className="text-2xl">طلباتك</h3>
              <div className="mt-3 space-y-2">
                {(mine.data ?? []).map((order) => (
                  <p key={order.id} className="rounded-xl bg-[#ead9dd] px-3 py-2 text-sm dark:bg-[#2a1525]">
                    {order.plan?.name ?? "باقة"} · {order.status === "pending" ? "قيد المراجعة" : order.status === "confirmed" ? "مفعّل" : "لم يُعتمد"} · {money(order.amountCents)}
                  </p>
                ))}
                {!mine.data?.length && <p className="text-sm text-[#705466] dark:text-[#ead9dd]">لم تُرسل تحويلًا بعد. الغرف إلى نوفمبر مفتوحة كرمًا.</p>}
              </div>
            </div>
            {org.data ? (
              <div className="rounded-[2.2rem] border border-[#371931]/10 bg-white/70 p-6">
                <h3 className="flex items-center gap-2 text-2xl"><Users className="h-5 w-5" /> {org.data.name}</h3>
                <p className="mt-2 text-sm text-[#705466]">{org.data.members.length} / {org.data.seatLimit} مقاعد</p>
                <ul className="mt-3 space-y-1 text-sm">
                  {org.data.members.map((member) => (
                    <li key={member.id}>{member.name || member.email} · {member.role === "owner" ? "مالك" : "رفيق"}</li>
                  ))}
                </ul>
                {org.data.myRole === "owner" ? (
                  <form
                    className="mt-4 flex gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      // Enter in the field submits too, so the guard lives here, not only on the button.
                      if (invite.isPending) return;
                      invite.mutate({ email: inviteEmail });
                    }}
                  >
                    <input value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="بريد الرفيق" className="flex-1 rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2 text-sm" />
                    <button type="submit" disabled={invite.isPending} className="rounded-full bg-[#371931] px-4 text-xs font-bold text-[#fff3e5] disabled:opacity-60">دعوة</button>
                  </form>
                ) : null}
              </div>
            ) : null}
            <ul className="space-y-2 text-sm text-[#705466]">
              {["يومك مجاني.", "المواد مجانية.", "العبادة مجانية.", "الغرفة… للذين اختاروا أن يكتملوا معًا."].map((line) => (
                <li key={line} className="flex items-center gap-2"><Check className="h-4 w-4 text-[#5b334f]" /> {line}</li>
              ))}
            </ul>
            <p className="text-sm font-bold"><a href="/privacy" className="underline">بيان الخصوصية</a></p>
          </aside>
        </div>
      </section>
    </main>
  );
}
