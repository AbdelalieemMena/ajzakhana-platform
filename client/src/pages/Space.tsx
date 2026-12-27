import React, { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, Coffee, Heart, Lightbulb, Loader2, Plus, RotateCw, Send, Sparkles, Trash2, Wind } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { productEmptyCopy } from "@/lib/productPresentation";
import { MascotEmptyState } from "@/components/MascotEmptyState";
import Tasbih from "@/components/Tasbih";
import FavoriteSources from "@/components/FavoriteSources";

const restActivities = [
  { key: "water", title: "اشرب ماء", text: "دقيقة واحدة تكفي.", icon: Coffee },
  { key: "stretch", title: "تمدد بسيط", text: "حرّك كتفك ورقبتك لدقيقتين.", icon: Wind },
  { key: "walk", title: "امشِ قليلًا", text: "خمس دقائق بعيدًا عن الشاشة.", icon: Heart },
  { key: "breathe", title: "تنفّس ببطء", text: "أربع أنفاس هادئة، ثم ارجع.", icon: Sparkles },
  { key: "dhikr", title: "ذكر قصير", text: "استغفر بهدوء عشر مرات.", icon: Lightbulb },
] as const;

const cardTone: Record<string, string> = {
  cream: "border-[#fff3e5] bg-[#ead9dd]",
  rose: "border-[#fff3e5] bg-[#ead9dd]",
  sage: "border-[#9b7b3d] bg-[#ead9dd]",
  plum: "border-[#705466] bg-[#ead9dd]",
};

export default function Space() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const cards = trpc.product.canvas.list.useQuery(undefined, { enabled: Boolean(user) });
  const recent = trpc.product.rest.recent.useQuery(undefined, { enabled: Boolean(user) });
  const choose = trpc.product.rest.choose.useMutation({
    onSuccess: () => utils.product.rest.recent.invalidate(),
    onError: () => toast.error("تعذر تسجيل الاستراحة الآن."),
  });
  const addCard = trpc.product.canvas.add.useMutation({ onSuccess: () => utils.product.canvas.list.invalidate() });
  const removeCard = trpc.product.canvas.remove.useMutation({
    onSuccess: () => utils.product.canvas.list.invalidate(),
    onError: () => toast.error("تعذر حذف البطاقة الآن."),
  });
  const reorderCard = trpc.product.canvas.reorder.useMutation({
    onSuccess: () => utils.product.canvas.list.invalidate(),
    onError: () => toast.error("تعذر إعادة ترتيب البطاقة."),
  });
  const [picked, setPicked] = useState<string | null>(null);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [cardType, setCardType] = useState<"note" | "goal" | "link">("note");
  const [checklistItem, setChecklistItem] = useState("");
  const [checklistItems, setChecklistItems] = useState<string[]>([]);
  const [completedChecklist, setCompletedChecklist] = useState<Record<string, boolean>>({});
  const [canvasFeedback, setCanvasFeedback] = useState<"success" | "error" | null>(null);
  const suggestion = useMemo(() => restActivities.find((activity) => activity.key === picked), [picked]);

  const chooseActivity = (key: typeof restActivities[number]["key"]) => {
    setPicked(key);
    choose.mutate({ activityKey: key });
  };

  const spinWheel = () => {
    if (wheelSpinning) return;
    const chosen = restActivities[Math.floor(Math.random() * restActivities.length)];
    setWheelSpinning(true);
    setWheelAngle((angle) => angle + 720 + restActivities.findIndex((item) => item.key === chosen.key) * 72);
    window.setTimeout(() => {
      chooseActivity(chosen.key);
      setWheelSpinning(false);
    }, 720);
  };

  const addChecklistItem = () => {
    const item = checklistItem.trim();
    if (!item || checklistItems.length >= 12) return;
    setChecklistItems((items) => [...items, item]);
    setChecklistItem("");
  };

  const createCard = async () => {
    if (addCard.isPending) return;
    const trimmedContent = content.trim();
    const fallbackTitle = trimmedContent.split("\n")[0]?.trim() || checklistItems[0]?.trim() || "مساحة جديدة";
    const nextTitle = title.trim() || fallbackTitle;
    const checklistText = checklistItems.length ? `\n\n${checklistItems.map((item) => `☐ ${item}`).join("\n")}` : "";
    const nextContent = `${trimmedContent}${checklistText}`.trim() || null;
    setCanvasFeedback(null);
    try {
      await addCard.mutateAsync({ title: nextTitle, content: nextContent, cardType: checklistItems.length ? "goal" : cardType, color: checklistItems.length ? "sage" : "cream" });
      await cards.refetch();
      setTitle(""); setContent(""); setCardType("note"); setChecklistItems([]); setCompletedChecklist({});
      setCanvasFeedback("success");
      toast.success(checklistItems.length ? "أُضيفت بطاقة الـChecklist إلى مساحتك." : "أُضيفت البطاقة إلى مساحتك.");
    } catch {
      setCanvasFeedback("error");
      toast.error("تعذر حفظ البطاقة الآن. جرّب مرة أخرى بعد التأكد من تسجيل الدخول والاتصال.");
    }
  };

  if (user && (cards.isLoading || recent.isLoading)) return <DashboardLayout><LoadingState /></DashboardLayout>;
  if (user && (cards.isError || recent.isError)) return <DashboardLayout><ErrorState retry={() => { cards.refetch(); recent.refetch(); }} /></DashboardLayout>;

  return <DashboardLayout><main className="mx-auto max-w-6xl space-y-8" dir="rtl">
    <header className="relative overflow-hidden rounded-[2.4rem] border border-[#9b7b3d]/20 bg-[linear-gradient(135deg,#ead9dd_0%,#ead9dd_50%,#ead9dd_100%)] p-7 shadow-[0_20px_60px_rgba(55,25,49,.08)] dark:border-white/10 dark:bg-[linear-gradient(135deg,#371931_0%,#5b334f_55%,#371931_100%)] sm:p-9"><div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full border border-[#9b7b3d]/25" /><div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-sm font-bold tracking-wide text-[#9b7b3d]">راحتي ومساحتي</p><h1 className="mt-2 font-display text-5xl leading-tight text-[#371931] dark:text-[#fff3e5]">مكانك الذي يشبهك.</h1><p className="mt-2 max-w-xl text-[#705466] dark:text-[#fff3e5]">استراحة مقصودة، ذكر هادئ، وCanvas يرتّب أفكارك دون أن يضيف ازدحامًا جديدًا.</p></div><div className="flex items-center gap-2 text-xs font-bold text-[#5b334f] dark:text-[#9b7b3d]"><span className="h-2 w-2 rounded-full bg-[#5b334f]" /> مساحة شخصية هادئة</div></div></header>

    <a href="https://t.me/Ajzak7hana" target="_blank" rel="noreferrer" className="group flex flex-col gap-4 rounded-[2rem] border border-[#5b334f]/20 bg-[#ead9dd]/75 p-5 text-right shadow-[0_18px_50px_rgba(74,124,121,.08)] transition duration-200 hover:-translate-y-0.5 hover:border-[#9b7b3d]/55 hover:bg-[#ead9dd] dark:border-white/10 dark:bg-white/[.06] sm:flex-row sm:items-center sm:justify-between sm:p-6"><div className="flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#5b334f] text-white shadow-md"><Send className="h-5 w-5" /></span><div><p className="text-sm font-bold text-[#371931] dark:text-[#d4af5a]">مجتمع أجزخانة</p><p className="mt-1 text-xs leading-5 text-[#705466] dark:text-[#ead9dd]">شارك محاولتك اليومية وتابع محتوى المجتمع الهادئ على Telegram.</p></div></div><span className="inline-flex items-center justify-center rounded-full bg-[#371931] px-4 py-2.5 text-xs font-bold text-[#fff3e5] transition group-hover:bg-[#5b334f]">انضم الآن</span></a>

    <section className="grid gap-6 lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative overflow-hidden rounded-[2.2rem] bg-[#371931] p-6 text-[#fff3e5] shadow-[0_24px_70px_rgba(55,25,49,.2)] sm:p-7"><div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full border border-[#5b334f]/40" /><div className="relative"><div className="flex items-start justify-between"><div><p className="text-sm font-bold text-[#9b7b3d]">استراحة محسوبة</p><h2 className="mt-2 font-display text-4xl">ما الذي تحتاجه الآن؟</h2><p className="mt-2 max-w-sm text-sm leading-6 text-[#fff3e5]">دع العجلة تقترح خطوة صغيرة، أو اختر ما يناسب إيقاعك مباشرة.</p></div><span className="grid h-12 w-12 place-items-center rounded-2xl border border-[#9b7b3d]/25 bg-white/10"><Sparkles className="h-5 w-5 text-[#9b7b3d]" /></span></div><div className="relative mx-auto mt-7 grid h-56 w-56 place-items-center" aria-label="عجلة الراحة"><span className="absolute -top-1 z-20 text-3xl text-[#9b7b3d]">▼</span><div className="absolute inset-2 rounded-full border border-white/20 bg-white/5" /><div className="h-48 w-48 rounded-full border-8 border-[#fff3e5]/70 shadow-2xl transition-transform duration-700 ease-out" style={{ transform: `rotate(${wheelAngle}deg)`, background: "conic-gradient(#705466 0 20%, #9b7b3d 20% 40%, #fff3e5 40% 60%, #ead9dd 60% 80%, #705466 80% 100%)" }} /><div className="absolute grid h-20 w-20 place-items-center rounded-full border-4 border-[#9b7b3d] bg-[#371931] text-center text-xs font-bold leading-5 text-[#fff3e5] shadow-xl">استراحة<br />مقصودة</div></div><button onClick={spinWheel} disabled={wheelSpinning || choose.isPending} className="mx-auto mt-1 flex items-center gap-2 rounded-full bg-[#fff3e5] px-6 py-3 text-sm font-bold text-[#371931] shadow-lg transition hover:-translate-y-0.5 hover:bg-white disabled:cursor-wait disabled:opacity-70" aria-label="لف عجلة الراحة">{wheelSpinning ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />}{wheelSpinning ? "نختار لك…" : "لف العجلة"}</button><div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">{restActivities.map((activity) => { const Icon = activity.icon; return <button onClick={() => chooseActivity(activity.key)} disabled={choose.isPending} key={activity.key} className={`rounded-2xl border p-3 text-right transition hover:-translate-y-0.5 disabled:opacity-60 ${picked === activity.key ? "border-[#9b7b3d] bg-[#fff3e5] text-[#371931]" : "border-white/10 bg-white/10 hover:bg-white/15"}`}><Icon className="h-4 w-4" /><p className="mt-2 text-sm font-bold">{activity.title}</p><p className="mt-1 text-[11px] opacity-75">{activity.text}</p></button>; })}</div>{suggestion ? <div className="mt-4 rounded-2xl border border-[#9b7b3d]/50 bg-[#9b7b3d]/10 p-3 text-sm"><span className="font-bold text-[#9b7b3d]">اختيارك الآن:</span> {suggestion.title}. خذه ببطء ثم ارجع لخطوتك التالية.</div> : <div className="mt-4 rounded-2xl border border-dashed border-white/25 p-3 text-center text-sm text-[#fff3e5]">{productEmptyCopy.rest}</div>}</div></section>
      <Tasbih />
    </section>

    <section id="canvas-section" className="relative overflow-hidden rounded-[2.2rem] border border-[#371931]/10 bg-[linear-gradient(145deg,rgba(255,255,255,.85),rgba(247,231,225,.62))] p-6 shadow-[0_22px_65px_rgba(55,25,49,.1)] backdrop-blur-xl dark:border-white/10 dark:bg-[linear-gradient(145deg,rgba(36,24,37,.92),rgba(31,43,43,.75))] sm:p-7"><div className="pointer-events-none absolute -left-20 -top-20 h-48 w-48 rounded-full bg-[#705466]/25 blur-3xl" /><div className="relative flex items-center justify-between gap-3"><div><p className="text-sm font-bold text-[#9b7b3d]">Canvas</p><h2 className="font-display text-3xl text-[#371931] dark:text-[#fff3e5]">بطاقات مساحتي</h2><p className="mt-1 text-sm text-[#705466] dark:text-[#fff3e5]">رتّب أفكارك في بطاقات صغيرة قابلة للحركة.</p></div><span className="rounded-full bg-[#ead9dd] px-3 py-1 text-xs font-bold text-[#705466]">{cards.data?.length ?? 0} بطاقة</span></div><div className="relative mt-5 grid gap-3 sm:grid-cols-2">{cards.data?.length ? cards.data.map((card, index) => <article key={card.id} className={`group relative min-h-40 rounded-2xl border-r-4 p-5 shadow-[0_8px_24px_rgba(55,25,49,.06)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_16px_34px_rgba(55,25,49,.12)] ${cardTone[card.color] ?? cardTone.cream}`}><div className="absolute left-3 top-3 flex gap-1 rounded-full bg-white/70 p-1 shadow-sm"><button disabled={index === 0 || reorderCard.isPending} onClick={() => reorderCard.mutate({ id: card.id, direction: "up" })} className="rounded-full p-1 text-[#705466] transition hover:bg-[#ead9dd] disabled:opacity-30" aria-label={`نقل بطاقة ${card.title} لأعلى`}><ArrowUp className="h-4 w-4" /></button><button disabled={index === (cards.data?.length ?? 0) - 1 || reorderCard.isPending} onClick={() => reorderCard.mutate({ id: card.id, direction: "down" })} className="rounded-full p-1 text-[#705466] transition hover:bg-[#ead9dd] disabled:opacity-30" aria-label={`نقل بطاقة ${card.title} لأسفل`}><ArrowDown className="h-4 w-4" /></button><button disabled={removeCard.isPending} onClick={() => removeCard.mutate({ id: card.id })} className="rounded-full p-1 text-[#5b334f] transition hover:bg-[#ead9dd] disabled:opacity-40" aria-label={`حذف بطاقة ${card.title}`}><Trash2 className="h-4 w-4" /></button></div><h3 className="ml-24 font-bold text-[#371931]">{card.title}</h3><div className="mt-4 space-y-2 text-sm leading-6 text-[#705466]">{card.content ? card.content.split("\n").map((line, lineIndex) => { const isChecklist = line.startsWith("☐ ") || line.startsWith("☑ "); const item = line.slice(2); const key = `${card.id}-${lineIndex}`; return isChecklist ? <button type="button" key={key} onClick={() => setCompletedChecklist((current) => ({ ...current, [key]: !current[key] }))} className={`flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-right transition hover:bg-white/60 ${completedChecklist[key] ? "text-[#9b7b3d] line-through" : ""}`}><span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${completedChecklist[key] ? "border-[#9b7b3d] bg-[#9b7b3d] text-white" : "border-[#9b7b3d]/45"}`}>{completedChecklist[key] ? <Check className="h-3.5 w-3.5" /> : null}</span><span>{item}</span></button> : line ? <p key={key}>{line}</p> : <span key={key} className="block h-1" />; }) : <p>بطاقة جديدة في مساحتك.</p>}</div></article>) : <div className="sm:col-span-2"><MascotEmptyState title={productEmptyCopy.canvas.title} description={productEmptyCopy.canvas.description} /></div>}</div><div className="relative mt-6 rounded-[1.5rem] border border-dashed border-[#9b7b3d]/35 bg-[#ead9dd]/80 p-5 shadow-inner dark:border-[#9b7b3d]/25 dark:bg-white/5"><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="عنوان البطاقة (اختياري إذا كتبت محتوى)" aria-label="عنوان بطاقة Canvas" className="w-full bg-transparent font-bold text-[#371931] outline-none placeholder:text-[#705466] dark:text-[#fff3e5] dark:placeholder:text-[#ead9dd]/60" /><textarea value={content} onChange={(event) => setContent(event.target.value)} placeholder="ملاحظة، فكرة، أو رابط تريد الرجوع إليه…" aria-label="محتوى بطاقة Canvas" className="mt-3 min-h-20 w-full resize-none bg-transparent text-sm leading-6 text-[#705466] outline-none placeholder:text-[#705466] dark:text-[#fff3e5] dark:placeholder:text-[#ead9dd]/60" /><div className="mt-3 flex flex-wrap gap-2"><select value={cardType} onChange={(event) => setCardType(event.target.value as "note" | "goal" | "link")} aria-label="نوع بطاقة Canvas" className="rounded-full border border-[#371931]/12 bg-white/70 px-3 py-2 text-xs font-bold text-[#5b334f] outline-none dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"><option className="text-[#371931]" value="note">ملاحظة</option><option className="text-[#371931]" value="goal">هدف</option><option className="text-[#371931]" value="link">رابط</option></select><input value={checklistItem} onChange={(event) => setChecklistItem(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addChecklistItem(); } }} placeholder="أضف خطوة للـ checklist" aria-label="عنصر checklist" className="min-w-0 flex-1 rounded-full border border-[#371931]/12 bg-white/70 px-4 py-2 text-xs text-[#371931] outline-none placeholder:text-[#705466] dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5] dark:placeholder:text-[#ead9dd]/60" /><button type="button" onClick={addChecklistItem} disabled={!checklistItem.trim() || checklistItems.length >= 12} className="rounded-full border border-[#9b7b3d]/45 px-3 py-2 text-xs font-bold text-[#705466] transition hover:bg-[#ead9dd] disabled:opacity-40 dark:text-[#d4af5a]">+ خطوة</button></div>{checklistItems.length ? <div className="mt-3 flex flex-wrap gap-2">{checklistItems.map((item) => <span key={item} className="inline-flex items-center gap-1 rounded-full bg-[#4e7a74] px-3 py-1.5 text-xs font-bold text-[#fff3e5]"><Check className="h-3 w-3" />{item}</span>)}</div> : null}<div className="mt-4 flex items-center justify-between gap-3"><span className="text-xs text-[#705466] dark:text-[#ead9dd]">أضف ملاحظة أو حوّلها إلى Checklist صغيرة قابلة للإنجاز.</span><button type="button" onClick={() => void createCard()} disabled={addCard.isPending} className="flex items-center rounded-full bg-[#371931] px-4 py-2.5 text-sm font-bold text-[#fff3e5] shadow-[0_8px_20px_rgba(55,25,49,.16)] transition hover:-translate-y-0.5 hover:bg-[#5b334f] active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-50"><Plus className="ml-1 h-4 w-4" />{addCard.isPending ? "جارٍ الحفظ…" : "أضف للـ Canvas"}</button></div>{canvasFeedback === "success" ? <p className="mt-3 rounded-xl bg-[#4e7a74] px-3 py-2 text-xs font-bold text-[#fff3e5]">تمت إضافة البطاقة إلى مساحتك.</p> : canvasFeedback === "error" ? <p className="mt-3 rounded-xl bg-[#8a2f38] px-3 py-2 text-xs font-bold text-[#fff3e5]">لم تُحفظ البطاقة. حاول مرة أخرى.</p> : null}</div></section>
    <FavoriteSources />
    <p className="text-xs text-[#705466]">اختيارات الراحة الأخيرة: {recent.data?.length ? recent.data.map((entry) => restActivities.find((item) => item.key === entry.activityKey)?.title).filter(Boolean).join(" · ") : "لا توجد اختيارات بعد؛ جرّب عجلة الراحة حين تحتاج دقيقة لنفسك."}</p>
  </main></DashboardLayout>;
}

function LoadingState() { return <div className="grid min-h-[55vh] place-items-center" dir="rtl"><div className="rounded-[2rem] border border-[#371931]/10 bg-white/45 px-8 py-10 text-center"><Sparkles className="mx-auto h-7 w-7 animate-pulse text-[#705466]" /><p className="mt-4 font-display text-3xl text-[#371931]">نجهّز مساحتك…</p></div></div>; }
function ErrorState({ retry }: { retry: () => void }) { return <div className="grid min-h-[55vh] place-items-center" dir="rtl"><div className="rounded-[2rem] border border-[#5b334f]/30 bg-[#ead9dd] px-8 py-10 text-center"><p className="font-display text-3xl text-[#371931]">تعذر تحميل مساحتك</p><button onClick={retry} className="mt-5 rounded-full bg-[#371931] px-5 py-2.5 font-bold text-[#fff3e5]">إعادة المحاولة</button></div></div>; }
