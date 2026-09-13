import { useState } from "react";
import { ExternalLink, FolderHeart, Link2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

const sourceLabels: Record<string, string> = {
  lecture: "محاضرة",
  reference: "مرجع",
  channel: "قناة",
  podcast: "بودكاست",
  sheikh: "شيخ",
  quran: "مصحف",
  tool: "أداة",
  team: "فريق",
  other: "مصدر",
};

export default function FavoriteSources() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const sources = trpc.product.sources.list.useQuery(undefined, { enabled: Boolean(user) });
  const subjects = trpc.product.study.list.useQuery(undefined, { enabled: Boolean(user) });
  const addSource = trpc.product.sources.add.useMutation({ onSuccess: () => { utils.product.sources.list.invalidate(); toast.success("أُضيف المصدر إلى مكتبتك."); } });
  const removeSource = trpc.product.sources.remove.useMutation({ onSuccess: () => { utils.product.sources.list.invalidate(); toast.success("أُزيل المصدر."); } });
  const openSource = trpc.product.sources.open.useMutation({ onSuccess: () => utils.product.sources.list.invalidate() });
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [sourceType, setSourceType] = useState("reference");
  const [subjectId, setSubjectId] = useState("");

  const createSource = () => {
    if (!name.trim() || !url.trim()) return toast.error("أكمل اسم المصدر والرابط أولًا.");
    addSource.mutate({ name, url, sourceType: sourceType as "lecture" | "reference" | "channel" | "podcast" | "sheikh" | "quran" | "tool" | "team" | "other", subjectId: subjectId ? Number(subjectId) : null });
    setName(""); setUrl("");
  };

  const openTracked = (source: NonNullable<typeof sources.data>[number]["source"]) => {
    window.open(source.url, "_blank", "noopener,noreferrer");
    openSource.mutate({ id: source.id });
  };

  return <section id="favorite-sources" className="relative overflow-hidden rounded-[2.2rem] border border-[#371931]/10 bg-[linear-gradient(145deg,rgba(255,255,255,.9),rgba(231,240,237,.68))] p-6 shadow-[0_22px_65px_rgba(55,25,49,.08)] dark:border-white/10 dark:bg-[linear-gradient(145deg,rgba(36,24,37,.94),rgba(31,43,43,.8))] sm:p-7" dir="rtl">
    <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full border border-[#5b334f]/20" />
    <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div className="flex items-start gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#5b334f] text-white shadow-md"><FolderHeart className="h-5 w-5" /></span><div><p className="text-sm font-bold text-[#9b7b3d] dark:text-[#705466]">مكتبتي السريعة</p><h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">مصادري المفضلة</h2><p className="mt-1 max-w-xl text-sm leading-6 text-[#9b7b3d] dark:text-[#9b7b3d]">اجمع محاضرتك ومرجع مشروعك ووردك اليومي في مكان واحد، واعرف المصادر التي تعود إليها فعلًا.</p></div></div><span className="self-end rounded-full bg-[#9b7b3d] px-3 py-1 text-xs font-bold text-[#9b7b3d] dark:bg-[#371931] dark:text-[#9b7b3d]">{sources.data?.length ?? 0} مصدر</span></div>

    <div className="relative mt-6 grid gap-3 sm:grid-cols-2">{sources.isLoading ? <div className="rounded-2xl bg-white/60 p-5 text-sm text-[#705466] dark:bg-white/10 dark:text-[#9b7b3d]">نرتب مكتبتك الصغيرة…</div> : sources.data?.length ? sources.data.map(({ source, subjectTitle }) => <article key={source.id} className="group flex min-w-0 items-center gap-3 rounded-2xl border border-[#5b334f]/15 bg-white/70 p-4 transition hover:-translate-y-0.5 hover:border-[#5b334f]/40 dark:bg-white/10"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#ead9dd] text-[#5b334f] dark:bg-[#371931] dark:text-[#9b7b3d]"><Link2 className="h-4 w-4" /></span><div className="min-w-0 flex-1"><p className="truncate font-bold text-[#371931] dark:text-[#fff3e5]">{source.name}</p><p className="mt-1 text-xs text-[#705466] dark:text-[#fff3e5]">{sourceLabels[source.sourceType] ?? "مصدر"}{subjectTitle ? ` · ${subjectTitle}` : ""} · فُتح {source.openCount} مرة</p></div><button type="button" onClick={() => openTracked(source)} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#371931] text-[#fff3e5] transition hover:-translate-y-0.5 hover:bg-[#5b334f]" aria-label={`فتح ${source.name}`}><ExternalLink className="h-4 w-4" /></button><button type="button" onClick={() => removeSource.mutate({ id: source.id })} disabled={removeSource.isPending} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[#5b334f] transition hover:bg-[#ead9dd] disabled:opacity-40" aria-label={`حذف ${source.name}`}><Trash2 className="h-4 w-4" /></button></article>) : <div className="rounded-[1.7rem] border border-dashed border-[#5b334f]/35 bg-[#ead9dd]/55 p-7 text-center dark:bg-[#371931]/30 sm:col-span-2"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#5b334f] text-white shadow-md"><FolderHeart className="h-6 w-6" /></div><h3 className="mt-4 font-display text-2xl text-[#9b7b3d] dark:text-[#9b7b3d]">أول مصدر تضيفه اليوم قد يختصر عليك ساعة غدًا.</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#9b7b3d] dark:text-[#9b7b3d]">ابدأ برابط محاضرة أو مرجع مشروع أو بودكاست تحب الرجوع إليه. نحن نحفظ الوصول السريع فقط، لا محتوى الروابط.</p></div>}</div>

    <div className="relative mt-5 rounded-[1.5rem] border border-dashed border-[#5b334f]/30 bg-white/60 p-4 dark:bg-white/5"><p className="text-xs font-bold text-[#9b7b3d] dark:text-[#9b7b3d]">أضف مصدرًا جديدًا</p><div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_.8fr_.8fr_auto]"><input value={name} onChange={(event) => setName(event.target.value)} placeholder="مثال: مرجع مادة الشبكات" aria-label="اسم المصدر" className="min-w-0 rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2.5 text-sm outline-none dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]" /><input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://…" type="url" dir="ltr" aria-label="رابط المصدر" className="min-w-0 rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2.5 text-sm outline-none dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]" /><select value={sourceType} onChange={(event) => setSourceType(event.target.value)} aria-label="نوع المصدر" className="rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"><option value="reference">مرجع</option><option value="lecture">محاضرة</option><option value="channel">قناة</option><option value="podcast">بودكاست</option><option value="sheikh">شيخ</option><option value="quran">مصحف</option><option value="tool">أداة</option><option value="team">فريق</option><option value="other">مصدر آخر</option></select><select value={subjectId} onChange={(event) => setSubjectId(event.target.value)} aria-label="المادة المرتبطة" className="rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"><option value="">بدون مادة</option>{subjects.data?.map((subject) => <option className="text-[#371931]" key={subject.id} value={subject.id}>{subject.title}</option>)}</select><button type="button" onClick={createSource} disabled={addSource.isPending} className="min-h-11 rounded-xl bg-[#5b334f] px-4 py-2.5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#9b7b3d] disabled:opacity-50"><Plus className="ml-1 inline h-4 w-4" />{addSource.isPending ? "جارٍ الحفظ" : "إضافة"}</button></div></div>
  </section>;
}
