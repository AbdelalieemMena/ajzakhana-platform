import React, { useEffect, useMemo, useState } from "react";
import { BookHeart, Check, ChevronDown, Headphones, Loader2, RefreshCw } from "lucide-react";
import { trpc } from "@/lib/trpc";

export default function HisnMuslim() {
  const hasHisnRouter = Boolean((trpc.product as unknown as { hisn?: { chapters?: unknown } }).hisn?.chapters);
  if (!hasHisnRouter) return <section className="rounded-[2rem] border border-[#371931]/10 bg-[#ead9dd] p-6" dir="rtl"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#371931] text-[#9b7b3d]"><BookHeart className="h-5 w-5" /></span><div><h2 className="font-display text-3xl text-[#371931]">حصن المسلم</h2><p className="mt-1 text-sm text-[#705466]">أذكارك اليومية في مكان هادئ.</p></div></div></section>;
  return <HisnMuslimLive />;
}

function HisnMuslimLive() {
  const [chapterId, setChapterId] = useState(27);
  const [completed, setCompleted] = useState<Record<number, number>>({});
  const chapters = trpc.product.hisn.chapters.useQuery();
  const chapter = trpc.product.hisn.chapter.useQuery({ chapterId }, { retry: 1 });

  useEffect(() => setCompleted({}), [chapterId]);
  const completedCount = useMemo(() => Object.values(completed).filter((count) => count > 0).length, [completed]);

  return (
    <section className="overflow-hidden rounded-[2rem] border border-[#371931]/10 bg-[linear-gradient(145deg,#ead9dd,#ead9dd)] p-6 shadow-[0_18px_55px_rgba(55,25,49,.08)]" dir="rtl" data-testid="hisn-muslim-section">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#371931] text-[#9b7b3d]"><BookHeart className="h-6 w-6" /></span>
          <div>
            <p className="text-sm font-bold text-[#9b7b3d]">رفقٌ بيومك</p>
            <h2 className="mt-1 font-display text-3xl text-[#371931]">حصن المسلم</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#705466]">أذكار من الكتاب والسنة في مكان هادئ، اختر فصلًا واقرأ على مهل.</p>
          </div>
        </div>
        <div className="rounded-full bg-white/80 px-3 py-2 text-xs font-bold text-[#705466]">{completedCount} مكتمل اليوم</div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-[#371931]/10 bg-white/75 px-4 py-3 text-sm font-bold text-[#371931]">
          <span className="sr-only">اختر فصل حصن المسلم</span>
          <select value={chapterId} onChange={(event) => setChapterId(Number(event.target.value))} className="min-w-0 flex-1 bg-transparent outline-none" disabled={chapters.isLoading}>
            {chapters.data?.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
          <ChevronDown className="h-4 w-4 text-[#705466]" />
        </label>
        {chapter.data ? <div className="flex items-center justify-center rounded-2xl bg-[#fff3e5] px-4 py-3 text-sm font-bold text-[#371931]">{chapter.data.items.length} ذكر</div> : null}
      </div>

      {chapter.isLoading ? <div className="grid min-h-32 place-items-center rounded-2xl border border-dashed border-[#371931]/15 bg-white/45"><Loader2 className="h-6 w-6 animate-spin text-[#705466]" /><span className="sr-only">جارٍ تحميل الفصل</span></div> : chapter.isError ? <div className="rounded-2xl border border-[#5b334f]/25 bg-[#ead9dd] p-5 text-center"><p className="font-bold text-[#371931]">تعذر تحميل هذا الفصل الآن</p><p className="mt-1 text-sm text-[#705466]">تحقق من الاتصال وحاول مرة أخرى.</p><button onClick={() => chapter.refetch()} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#371931] px-4 py-2 text-sm font-bold text-[#fff3e5]"><RefreshCw className="h-4 w-4" /> إعادة المحاولة</button></div> : chapter.data?.items.length ? <div className="mt-5 grid gap-3 sm:grid-cols-2">{chapter.data.items.map((item, index) => { const count = completed[item.id] ?? 0; const done = count >= item.repeat; return <article key={item.id} className={`rounded-2xl border p-5 transition ${done ? "border-[#9b7b3d] bg-[#ead9dd]" : "border-[#371931]/10 bg-white/75 hover:-translate-y-0.5 hover:shadow-md"}`}><div className="flex items-start justify-between gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#fff3e5] text-xs font-bold text-[#705466]">{index + 1}</span><p className="flex-1 whitespace-pre-wrap text-right text-base leading-8 text-[#5b334f]">{item.text}</p></div><div className="mt-4 flex items-center justify-between gap-3 border-t border-[#371931]/8 pt-3"><span className="text-xs text-[#705466]">التكرار: {item.repeat}</span><div className="flex items-center gap-2">{item.audioUrl ? <a href={item.audioUrl} target="_blank" rel="noreferrer" className="grid h-9 w-9 place-items-center rounded-full border border-[#371931]/10 bg-white text-[#705466]" aria-label="تشغيل الذكر صوتيًا"><Headphones className="h-4 w-4" /></a> : null}<button onClick={() => setCompleted((current) => ({ ...current, [item.id]: done ? 0 : item.repeat }))} className={`inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-bold transition ${done ? "bg-[#9b7b3d] text-[#9b7b3d]" : "bg-[#371931] text-[#fff3e5]"}`}>{done ? <Check className="h-3.5 w-3.5" /> : null}{done ? "تم الذكر" : "أتممت الذكر"}</button></div></div></article>; })}</div> : <p className="mt-5 rounded-2xl border border-dashed border-[#371931]/15 p-6 text-center text-sm text-[#705466]">لا توجد أذكار في هذا الفصل حاليًا.</p>}
    </section>
  );
}
