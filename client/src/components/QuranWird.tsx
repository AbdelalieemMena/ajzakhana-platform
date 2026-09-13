import React, { useEffect, useMemo, useRef, useState } from "react";
import { BookMarked, BookOpenCheck, ExternalLink, Save } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { readQuranSnapshot, saveQuranSnapshot } from "@/lib/offline";

const SURAH_NAMES = [
  "الفاتحة",
  "البقرة",
  "آل عمران",
  "النساء",
  "المائدة",
  "الأنعام",
  "الأعراف",
  "الأنفال",
  "التوبة",
  "يونس",
  "هود",
  "يوسف",
  "الرعد",
  "إبراهيم",
  "الحجر",
  "النحل",
  "الإسراء",
  "الكهف",
  "مريم",
  "طه",
  "الأنبياء",
  "الحج",
  "المؤمنون",
  "النور",
  "الفرقان",
  "الشعراء",
  "النمل",
  "القصص",
  "العنكبوت",
  "الروم",
  "لقمان",
  "السجدة",
  "الأحزاب",
  "سبأ",
  "فاطر",
  "يس",
  "الصافات",
  "ص",
  "الزمر",
  "غافر",
  "فصلت",
  "الشورى",
  "الزخرف",
  "الدخان",
  "الجاثية",
  "الأحقاف",
  "محمد",
  "الفتح",
  "الحجرات",
  "ق",
  "الذاريات",
  "الطور",
  "النجم",
  "القمر",
  "الرحمن",
  "الواقعة",
  "الحديد",
  "المجادلة",
  "الحشر",
  "الممتحنة",
  "الصف",
  "الجمعة",
  "المنافقون",
  "التغابن",
  "الطلاق",
  "التحريم",
  "الملك",
  "القلم",
  "الحاقة",
  "المعارج",
  "نوح",
  "الجن",
  "المزمل",
  "المدثر",
  "القيامة",
  "الإنسان",
  "المرسلات",
  "النبأ",
  "النازعات",
  "عبس",
  "التكوير",
  "الانفطار",
  "المطففين",
  "الانشقاق",
  "البروج",
  "الطارق",
  "الأعلى",
  "الغاشية",
  "الفجر",
  "البلد",
  "الشمس",
  "الليل",
  "الضحى",
  "الشرح",
  "التين",
  "العلق",
  "القدر",
  "البينة",
  "الزلزلة",
  "العاديات",
  "القارعة",
  "التكاثر",
  "العصر",
  "الهمزة",
  "الفيل",
  "قريش",
  "الماعون",
  "الكوثر",
  "الكافرون",
  "النصر",
  "المسد",
  "الإخلاص",
  "الفلق",
  "الناس",
] as const;

const modeLabels = { surah: "سورة", juz: "جزء", hizb: "حزب" } as const;
const limits = { surah: 114, juz: 30, hizb: 60 } as const;
type Mode = keyof typeof modeLabels;
type CachedQuranWird = {
  title: string;
  subtitle: string;
  mushafUrl: string;
  ayahCount: number;
};

const DEFAULT_RECITER = "minshawi" as const;
export default function QuranWird() {
  const { user } = useAuth();
  const quranApi = trpc.product.quran;
  const [mode, setMode] = useState<Mode>("surah");
  const [targetNumber, setTargetNumber] = useState(1);
  const [openMushaf, setOpenMushaf] = useState(true);
  const [cachedWird, setCachedWird] = useState<CachedQuranWird | null>(() =>
    user?.id ? readQuranSnapshot<CachedQuranWird>(user.id) : null
  );
  const [hydrated, setHydrated] = useState(false);
  const [saved, setSaved] = useState(false);
  const preference = quranApi.preference.useQuery();
  const savePreference = quranApi.savePreference.useMutation({
    onSuccess: () => {
      setSaved(true);
      setTimeout(() => setSaved(false), 2200);
      void preference.refetch();
    },
  });
  const input = useMemo(
    () => ({ mode, targetNumber, reciter: DEFAULT_RECITER, openMushaf }),
    [mode, targetNumber, openMushaf]
  );
  const wird = quranApi.wird.useQuery(input, { enabled: hydrated, retry: 1 });

  useEffect(() => {
    if (preference.data && !hydrated) {
      setMode(preference.data.mode);
      setTargetNumber(preference.data.targetNumber);
      setOpenMushaf(preference.data.openMushaf);
      setHydrated(true);
    }
  }, [hydrated, preference.data]);

  const targetOptions = useMemo(
    () => Array.from({ length: limits[mode] }, (_, index) => index + 1),
    [mode]
  );
  const handleModeChange = (nextMode: Mode) => {
    setMode(nextMode);
    setTargetNumber(1);
  };
  const handleSave = () => {
    savePreference.mutate({
      mode,
      targetNumber,
      reciter: DEFAULT_RECITER,
      openMushaf,
    });
    if (openMushaf && displayWird?.mushafUrl)
      window.open(displayWird.mushafUrl, "_blank", "noopener,noreferrer");
  };

  useEffect(() => {
    if (user?.id) setCachedWird(readQuranSnapshot<CachedQuranWird>(user.id));
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || !wird.data) return;
    setCachedWird(wird.data as CachedQuranWird);
    saveQuranSnapshot(user.id, wird.data);
  }, [user?.id, wird.data]);

  const displayWird = (wird.data ?? cachedWird) as CachedQuranWird | undefined;
  const ready = hydrated || Boolean(preference.data);

  return (
    <section
      id="quran-wird-section"
      className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-5 shadow-[0_18px_50px_rgba(55,25,49,.06)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_60px_rgba(55,25,49,.1)] dark:border-white/10 dark:bg-white/[.06]"
      dir="rtl"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#371931] text-[#9b7b3d] shadow-lg">
            <BookMarked className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#9b7b3d]">وردك على مهل</p>
            <h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">
              المصحف والتلاوة
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#705466] dark:text-[#fff3e5]">
              اختر السورة أو الجزء أو الحزب، وليبقى وردك حاضرًا كل يوم.
            </p>
          </div>
        </div>
        <a
          href="https://quran.com"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-[#371931]/15 px-4 py-2 text-xs font-bold text-[#5b334f] transition hover:-translate-y-0.5 hover:border-[#9b7b3d]/50 dark:border-white/15 dark:text-[#fff3e5]"
        >
          <BookOpenCheck className="h-4 w-4" /> تصفح المصحف
        </a>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <label className="space-y-2 text-xs font-bold text-[#705466] dark:text-[#fff3e5]">
          <span>نوع الورد</span>
          <select
            value={mode}
            onChange={event => handleModeChange(event.target.value as Mode)}
            className="w-full rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-3 text-sm text-[#371931] outline-none transition focus:border-[#9b7b3d] dark:border-white/10 dark:bg-[#371931] dark:text-[#fff3e5]"
          >
            <option value="surah">بالسورة</option>
            <option value="juz">بالجزء</option>
            <option value="hizb">بالحزب</option>
          </select>
        </label>
        <label className="space-y-2 text-xs font-bold text-[#705466] dark:text-[#fff3e5]">
          <span>{mode === "surah" ? "السورة" : `رقم ${modeLabels[mode]}`}</span>
          <select
            value={targetNumber}
            onChange={event => setTargetNumber(Number(event.target.value))}
            className="w-full rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-3 text-sm text-[#371931] outline-none transition focus:border-[#9b7b3d] dark:border-white/10 dark:bg-[#371931] dark:text-[#fff3e5]"
          >
            {targetOptions.map(value => (
              <option key={value} value={value}>
                {mode === "surah"
                  ? `${value} · ${SURAH_NAMES[value - 1]}`
                  : `${modeLabels[mode]} ${value}`}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-col justify-end gap-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-3 text-xs font-bold text-[#705466] transition hover:border-[#9b7b3d]/50 dark:border-white/10 dark:bg-[#371931] dark:text-[#fff3e5]">
            <input
              type="checkbox"
              checked={openMushaf}
              onChange={event => setOpenMushaf(event.target.checked)}
              className="h-4 w-4 accent-[#371931]"
            />{" "}
            افتح المصحف عند الحفظ
          </label>
          <button
            type="button"
            onClick={handleSave}
            disabled={savePreference.isPending || !ready}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#371931] px-4 py-3 text-sm font-bold text-[#fff3e5] transition hover:-translate-y-0.5 hover:bg-[#5b334f] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-4 w-4" />{" "}
            {savePreference.isPending
              ? "جارٍ الحفظ…"
              : saved
                ? "تم حفظ وردك"
                : "حفظ الورد"}
          </button>
        </div>
      </div>

      {preference.isLoading || !ready ? (
        <div className="mt-5 h-28 animate-pulse rounded-2xl bg-[#fff3e5] dark:bg-white/10" />
      ) : wird.isLoading && !cachedWird ? (
        <p className="mt-5 rounded-2xl bg-[#ead9dd] p-5 text-sm text-[#705466] dark:bg-white/10 dark:text-[#fff3e5]">
          نجهّز آيات وردك…
        </p>
      ) : wird.isError && !cachedWird ? (
        <div className="mt-5 rounded-2xl border border-[#5b334f]/25 bg-[#ead9dd] p-5 text-sm text-[#705466] dark:bg-[#371931] dark:text-[#ead9dd]">
          <p className="font-bold">تعذر تحميل الورد الآن.</p>
          <button
            type="button"
            onClick={() => void wird.refetch()}
            className="mt-3 rounded-full border border-current px-4 py-2 text-xs font-bold"
          >
            إعادة المحاولة
          </button>
        </div>
      ) : displayWird ? (
        <div className="mt-5 space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl bg-[#ead9dd] p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-white/10">
            <div>
              <p className="text-xs font-bold text-[#9b7b3d]">ورد اليوم</p>
              <h3 className="mt-1 font-display text-2xl text-[#371931] dark:text-[#fff3e5]">
                {displayWird.title}
              </h3>
              <p className="mt-1 text-xs text-[#705466] dark:text-[#fff3e5]">
                {displayWird.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                window.open(
                  displayWird.mushafUrl,
                  "_blank",
                  "noopener,noreferrer"
                )
              }
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#371931] px-4 py-2.5 text-xs font-bold text-[#fff3e5] transition hover:-translate-y-0.5"
            >
              <ExternalLink className="h-4 w-4" /> فتح المصحف
            </button>
          </div>
          <div className="mt-4 grid gap-3 lg:grid-cols-[1.15fr_.85fr]">
            <div className="rounded-2xl border border-[#371931]/10 bg-[#ead9dd]/70 p-5 dark:border-white/10 dark:bg-[#371931]/70">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#ead9dd] text-[#5b334f] dark:bg-[#371931] dark:text-[#fff3e5]">
                  <BookOpenCheck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">
                    وردك جاهز للقراءة
                  </p>
                  <p className="mt-1 text-xs text-[#705466] dark:text-[#fff3e5]">
                    {displayWird.ayahCount} آية · قراءة داخل المصحف
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-7 text-[#705466] dark:text-[#fff3e5]">
                اترك القراءة داخل المصحف لتأخذ مساحتها كاملة، وارجع إلى أجزخانة
                لمتابعة يومك.
              </p>
              <button
                type="button"
                onClick={() =>
                  window.open(
                    displayWird.mushafUrl,
                    "_blank",
                    "noopener,noreferrer"
                  )
                }
                className="mt-3 inline-flex items-center justify-center gap-2 rounded-full bg-[#371931] px-4 py-2.5 text-xs font-bold text-[#fff3e5] transition hover:-translate-y-0.5"
              >
                <BookOpenCheck className="h-4 w-4" /> افتح المصحف الآن
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
