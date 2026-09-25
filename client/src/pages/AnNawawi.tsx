import { BookOpen, ChevronDown, ChevronLeft, Search, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/DashboardLayout";
import { NAWAWI_HADITHS } from "@/data/nawawi40";

export default function AnNawawi() {
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState(1);
  const filtered = useMemo(() => {
    const normalized = query.trim();
    if (!normalized) return NAWAWI_HADITHS;
    return NAWAWI_HADITHS.filter((hadith) => `${hadith.id} ${hadith.title} ${hadith.text}`.includes(normalized));
  }, [query]);

  return (
    <DashboardLayout>
      <main className="page-motion reading-surface mx-auto max-w-6xl space-y-7" dir="rtl">
        <header className="relative overflow-hidden rounded-[2rem] bg-[#371931] p-7 text-[#fff3e5] shadow-[0_24px_70px_rgba(55,25,49,.2)] sm:p-10">
          <div className="absolute -left-16 -top-20 h-56 w-56 rounded-full border border-[#9b7b3d]/25" aria-hidden="true" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="flex items-center gap-2 text-sm font-bold text-[#9b7b3d]"><Sparkles className="h-4 w-4" /> زادٌ هادئ ليومك</p>
              <h1 className="mt-3 font-display text-4xl sm:text-6xl">الأربعون النووية</h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-[#fff3e5]">اقرأ الأحاديث، ابحث في موضوعاتها، وخذ من كل حديث خطوة صغيرة إلى فهمٍ أعمق وسلوكٍ أجمل.</p>
            </div>
            <button type="button" onClick={() => setLocation("/today")} className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-[#9b7b3d]/35 bg-[#9b7b3d]/10 px-4 py-2.5 text-sm font-bold text-[#fff3e5] transition hover:-translate-y-0.5 hover:bg-[#9b7b3d]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b7b3d] sm:self-auto"><ChevronLeft className="h-4 w-4" /> العودة إلى يومك</button>
          </div>
        </header>

        <section className="rounded-[2rem] border border-[#371931]/10 bg-white/60 p-5 shadow-[0_18px_50px_rgba(55,25,49,.06)] dark:border-white/10 dark:bg-white/[.06]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-sm font-bold text-[#9b7b3d]">المكتبة النبوية</p><h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">اختر حديثك اليوم</h2></div>
            <label className="relative block w-full sm:max-w-xs"><Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9b7b3d]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث برقم الحديث أو كلماته" className="w-full rounded-full border border-[#371931]/12 bg-[#ead9dd] py-3 pr-10 pl-4 text-sm text-[#371931] outline-none transition placeholder:text-[#705466] focus:border-[#9b7b3d] focus:ring-2 focus:ring-[#9b7b3d]/20 dark:border-white/15 dark:bg-[#371931] dark:text-[#fff3e5] dark:placeholder:text-[#fff3e5]" /></label>
          </div>
          <div className="mt-5 grid gap-3">
            {filtered.map((hadith) => {
              const isOpen = openId === hadith.id;
              return <article key={hadith.id} className={`overflow-hidden rounded-2xl border transition ${isOpen ? "border-[#9b7b3d]/50 bg-[#ead9dd] shadow-[0_12px_30px_rgba(55,25,49,.07)] dark:bg-[#371931]" : "border-[#371931]/10 bg-white/45 dark:border-white/10 dark:bg-white/[.04]"}`}>
                <button type="button" aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? 0 : hadith.id)} className="flex w-full items-center gap-3 px-4 py-4 text-right transition hover:bg-[#ead9dd]/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9b7b3d] dark:hover:bg-[#9b7b3d]/10">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#371931] text-sm font-bold text-[#9b7b3d]">{hadith.id}</span><span className="min-w-0 flex-1"><span className="block font-display text-xl text-[#371931] dark:text-[#fff3e5]">{hadith.title}</span><span className="mt-1 block text-xs text-[#705466] dark:text-[#fff3e5]">حديث من متن الإمام النووي</span></span><ChevronDown className={`h-5 w-5 shrink-0 text-[#9b7b3d] transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && <div className="border-t border-[#371931]/10 px-5 pb-5 pt-4 dark:border-white/10"><p className="font-arabic text-lg leading-[2.2] text-[#371931] dark:text-[#ead9dd]">{hadith.text}</p></div>}
              </article>;
            })}
          </div>
          {!filtered.length && <p className="py-10 text-center text-sm text-[#705466] dark:text-[#fff3e5]">لا يوجد حديث يطابق بحثك.</p>}
        </section>

        <footer className="flex flex-col gap-3 rounded-2xl border border-[#9b7b3d]/25 bg-[#fff3e5]/65 p-5 text-sm text-[#371931] dark:border-[#9b7b3d]/30 dark:bg-[#5b334f] dark:text-[#9b7b3d] sm:flex-row sm:items-center sm:justify-between"><p className="flex items-center gap-2 font-bold"><BookOpen className="h-4 w-4" /> المصدر: متن الأربعين النووية للإمام النووي</p><a href="https://sunnah.com/nawawi40" target="_blank" rel="noreferrer" className="font-bold underline decoration-[#9b7b3d]/50 underline-offset-4 transition hover:text-[#371931] dark:hover:text-[#fff3e5]">مراجعة المصدر</a></footer>
      </main>
    </DashboardLayout>
  );
}
