import { useEffect, useMemo, useState } from "react";
import React from "react";
import { useLocation } from "wouter";
import { BookMarked, Check, ChevronLeft, Clock3, ExternalLink, Link2, Moon, Save, Settings2, Sun, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { useTheme } from "@/contexts/ThemeContext";
import { trpc } from "@/lib/trpc";
import { TelegramLinkCard } from "@/components/TelegramLinkCard";
import { AdhanSettingsCard } from "@/components/PrayerAdhanWatcher";
import { ParentLinkCard } from "@/components/ParentLinkCard";
import { PersonalProfileCard } from "@/components/PersonalProfileCard";
import { PwaInstallCard } from "@/components/InstallPrompt";
import { ChangePasswordCard } from "@/components/ChangePasswordCard";
import { IconTile, SettingToggle } from "@/components/ui/surface";

const timezones = [
  "Africa/Cairo",
  "Asia/Riyadh",
  "Asia/Dubai",
  "Asia/Amman",
  "Europe/London",
  "UTC",
] as const;
const surahNames = ["الفاتحة", "البقرة", "آل عمران", "النساء", "المائدة", "الأنعام", "الأعراف", "الأنفال", "التوبة", "يونس", "هود", "يوسف", "الرعد", "إبراهيم", "الحجر", "النحل", "الإسراء", "الكهف", "مريم", "طه", "الأنبياء", "الحج", "المؤمنون", "النور", "الفرقان", "الشعراء", "النمل", "القصص", "العنكبوت", "الروم", "لقمان", "السجدة", "الأحزاب", "سبأ", "فاطر", "يس", "الصافات", "ص", "الزمر", "غافر", "فصلت", "الشورى", "الزخرف", "الدخان", "الجاثية", "الأحقاف", "محمد", "الفتح", "الحجرات", "ق", "الذاريات", "الطور", "النجم", "القمر", "الرحمن", "الواقعة", "الحديد", "المجادلة", "الحشر", "الممتحنة", "الصف", "الجمعة", "المنافقون", "التغابن", "الطلاق", "التحريم", "الملك", "القلم", "الحاقة", "المعارج", "نوح", "الجن", "المزمل", "المدثر", "القيامة", "الإنسان", "المرسلات", "النبأ", "النازعات", "عبس", "التكوير", "الانفطار", "المطففين", "الانشقاق", "البروج", "الطارق", "الأعلى", "الغاشية", "الفجر", "البلد", "الشمس", "الليل", "الضحى", "الشرح", "التين", "العلق", "القدر", "البينة", "الزلزلة", "العاديات", "القارعة", "التكاثر", "العصر", "الهمزة", "الفيل", "قريش", "الماعون", "الكوثر", "الكافرون", "النصر", "المسد", "الإخلاص", "الفلق", "الناس"] as const;

type Theme = "light" | "dark";
type Mode = "surah" | "juz" | "hizb";

const fieldClass = "mt-2 w-full rounded-2xl border border-[#371931]/12 bg-[#ead9dd] px-4 py-3 text-sm text-[#371931] outline-none transition focus:border-[#9b7b3d] focus:ring-2 focus:ring-[#9b7b3d]/15 dark:border-white/10 dark:bg-[#371931] dark:text-[#fff3e5]";
const accentColors = [
  { value: "#705466", label: "ورد أجزخانة" },
  { value: "#ead9dd", label: "وردي هادئ" },
  { value: "#4e7a74", label: "مريمية" },
  { value: "#9b7b3d", label: "ذهبي" },
  { value: "#5b334f", label: "أرجواني هادئ" },
] as const;

export default function Settings() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { theme: activeTheme, setTheme } = useTheme();
  const settings = trpc.product.settings.get.useQuery(undefined, { enabled: Boolean(user) });
  const notifications = trpc.notifications.get.useQuery(undefined, { enabled: Boolean(user) });
  const save = trpc.product.settings.save.useMutation({
    onSuccess: (next) => {
      setTheme(next.theme);
      try { localStorage.setItem("theme", next.theme); } catch { /* local storage may be unavailable */ }
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2400);
      void settings.refetch();
      toast.success("تم حفظ إعداداتك على حسابك");
    },
    onError: () => toast.error("تعذر حفظ الإعدادات الآن. حاول مرة أخرى."),
  });
  const saveNotifications = trpc.notifications.save.useMutation({
    onSuccess: () => void notifications.refetch(),
    onError: () => toast.error("تعذر حفظ مدينة الصلاة الآن."),
  });
  const [theme, setThemeValue] = useState<Theme>(activeTheme);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundVolume, setSoundVolume] = useState(70);
  const [primaryColor, setPrimaryColor] = useState("#705466");
  const [timezone, setTimezone] = useState("Africa/Cairo");
  const [mode, setMode] = useState<Mode>("surah");
  const [targetNumber, setTargetNumber] = useState(1);
  const [openMushaf, setOpenMushaf] = useState(true);
  const [favoriteSheikhName, setFavoriteSheikhName] = useState("");
  const [favoriteSheikhUrl, setFavoriteSheikhUrl] = useState("");
  const [favoritePodcastName, setFavoritePodcastName] = useState("");
  const [favoritePodcastUrl, setFavoritePodcastUrl] = useState("");
  const [locationCity, setLocationCity] = useState("");
  const [locationCountry, setLocationCountry] = useState("");
  const [saved, setSaved] = useState(false);

  const browserTimezone = useMemo(() => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return "Africa/Cairo"; }
  }, []);
  const timezoneOptions = useMemo(() => Array.from(new Set([browserTimezone, ...timezones])), [browserTimezone]);
  const targetOptions = useMemo(() => Array.from({ length: mode === "surah" ? 114 : mode === "juz" ? 30 : 60 }, (_, index) => index + 1), [mode]);

  useEffect(() => {
    if (!settings.data) return;
    setThemeValue(settings.data.theme);
    setSoundEnabled(settings.data.soundEnabled);
      setSoundVolume(settings.data.soundVolume);
      setPrimaryColor(settings.data.primaryColor);
      document.documentElement.style.setProperty("--ajzakhana-primary", settings.data.primaryColor);
      setTimezone(settings.data.timezone);
    setMode(settings.data.quran.mode);
    setTargetNumber(settings.data.quran.targetNumber);
    setOpenMushaf(settings.data.quran.openMushaf);
    setFavoriteSheikhName(settings.data.favoriteSheikhName ?? "");
    setFavoriteSheikhUrl(settings.data.favoriteSheikhUrl ?? "");
    setFavoritePodcastName(settings.data.favoritePodcastName ?? "");
    setFavoritePodcastUrl(settings.data.favoritePodcastUrl ?? "");
    if (settings.data.hasStoredTheme && settings.data.theme !== activeTheme) setTheme(settings.data.theme);
  }, [settings.data]);

  useEffect(() => {
    if (!notifications.data) return;
    setLocationCity(notifications.data.locationCity ?? "");
    setLocationCountry(notifications.data.locationCountry ?? "");
  }, [notifications.data]);

  const saveAll = () => {
    save.mutate({ theme, soundEnabled, soundVolume, primaryColor, timezone, quran: { mode, targetNumber, reciter: "minshawi", openMushaf }, favoriteSheikhName: favoriteSheikhName.trim() || null, favoriteSheikhUrl: favoriteSheikhUrl.trim() || null, favoritePodcastName: favoritePodcastName.trim() || null, favoritePodcastUrl: favoritePodcastUrl.trim() || null });
    document.documentElement.style.setProperty("--ajzakhana-primary", primaryColor);
    try { localStorage.setItem("ajzakhana-primary-color", primaryColor); } catch { /* local storage may be unavailable */ }
    saveNotifications.mutate({ focusEnabled: notifications.data?.focusEnabled ?? true, focusTime: notifications.data?.focusTime ?? null, prayerEnabled: notifications.data?.prayerEnabled ?? true, prayerMinutesBefore: notifications.data?.prayerMinutesBefore ?? 15, locationCity: locationCity.trim() || null, locationCountry: locationCountry.trim() || null, timezone });
  };
  const changeMode = (next: Mode) => { setMode(next); setTargetNumber(1); };

  return <DashboardLayout><main className="mx-auto max-w-5xl space-y-7" dir="rtl">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-sm font-bold text-[#9b7b3d]">مساحتك، على مقاسك</p><h1 className="mt-2 font-display text-5xl text-[#371931] dark:text-[#fff3e5]">الإعدادات</h1><p className="mt-2 max-w-2xl text-[#705466] dark:text-[#fff3e5]">تحكم في التجربة التي ترافقك كل يوم، وتُحفظ اختياراتك على حسابك.</p></div>
      <button type="button" onClick={() => setLocation("/today")} className="inline-flex items-center justify-center gap-2 rounded-full border border-[#371931]/14 bg-white/55 px-5 py-3 text-sm font-bold text-[#371931] transition hover:-translate-y-0.5 hover:border-[#9b7b3d]/50 dark:border-white/10 dark:bg-white/[.05] dark:text-[#fff3e5]"><ChevronLeft className="h-4 w-4" /> العودة إلى لوحة اليوم</button>
    </header>

    {settings.isLoading ? <div className="grid gap-5 md:grid-cols-2"><div className="h-64 animate-pulse rounded-[2rem] bg-[#ead9dd] dark:bg-white/10" /><div className="h-64 animate-pulse rounded-[2rem] bg-[#ead9dd] dark:bg-white/10" /></div> : settings.isError ? <section className="rounded-[2rem] border border-[#5b334f]/25 bg-[#ead9dd] p-6 text-[#705466] dark:bg-[#371931] dark:text-[#ead9dd]"><p className="font-bold">تعذر تحميل إعداداتك.</p><button type="button" onClick={() => void settings.refetch()} className="mt-4 rounded-full border border-current px-4 py-2 text-sm font-bold">إعادة المحاولة</button></section> : <>
      <section className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-6 shadow-[0_18px_50px_rgba(55,25,49,.05)] dark:border-white/10 dark:bg-white/[.06]"><div className="flex items-start gap-3"><IconTile tone="plum"><Settings2 className="h-5 w-5" /></IconTile><div><p className="text-sm font-bold" style={{ color: "var(--ajzakhana-primary)" }}>اللون الأساسي</p><h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">هوية على ذوقك</h2><p className="mt-2 text-sm leading-6 text-[#705466] dark:text-[#fff3e5]">اختر لون التمييز الذي يظهر في عناصر التحكم والتنبيهات واللمسات البصرية.</p></div></div><div className="mt-6 flex flex-wrap gap-3">{accentColors.map((color) => <button key={color.value} type="button" onClick={() => { setPrimaryColor(color.value); document.documentElement.style.setProperty("--ajzakhana-primary", color.value); }} className={`group inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#371931] ${primaryColor === color.value ? "border-[#371931] dark:border-white" : "border-[#371931]/12 dark:border-white/10"}`}><span className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: color.value }} />{color.label}{primaryColor === color.value && <Check className="h-4 w-4" style={{ color: color.value }} />}</button>)}</div><div className="mt-5 flex items-center gap-3 rounded-2xl border border-dashed border-[#371931]/15 p-4 dark:border-white/15"><span className="h-10 w-10 rounded-xl" style={{ backgroundColor: primaryColor }} /><div><p className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">معاينة اللون</p><p className="text-xs text-[#705466] dark:text-[#fff3e5]">سيتم حفظه عند الضغط على «حفظ الإعدادات».</p></div></div></section>

      <section className="grid gap-5 md:grid-cols-2">
        <article className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-6 shadow-[0_18px_50px_rgba(55,25,49,.05)] dark:border-white/10 dark:bg-white/[.06]"><div className="flex items-start gap-3"><IconTile tone="plum"><Settings2 className="h-5 w-5" /></IconTile><div><p className="text-sm font-bold text-[#9b7b3d]">المظهر</p><h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">هدوء بصري يناسبك</h2><p className="mt-2 text-sm leading-6 text-[#705466] dark:text-[#fff3e5]">بدّل بين النهاري والليلي، وسيظل اختيارك حاضرًا عند عودتك.</p></div></div><div className="mt-6 grid grid-cols-2 gap-3"><button type="button" onClick={() => { setThemeValue("light"); setTheme("light"); }} className={`flex items-center justify-center gap-2 rounded-2xl border p-4 text-sm font-bold transition hover:-translate-y-0.5 ${theme === "light" ? "border-[#9b7b3d] bg-[#fff3e5] text-[#371931]" : "border-[#371931]/10 bg-white/55 text-[#705466] dark:border-white/10 dark:bg-white/5 dark:text-[#fff3e5]"}`}><Sun className="h-4 w-4" /> نهاري {theme === "light" && <Check className="h-4 w-4" />}</button><button type="button" onClick={() => { setThemeValue("dark"); setTheme("dark"); }} className={`flex items-center justify-center gap-2 rounded-2xl border p-4 text-sm font-bold transition hover:-translate-y-0.5 ${theme === "dark" ? "border-[#9b7b3d] bg-[#371931] text-[#fff3e5]" : "border-[#371931]/10 bg-white/55 text-[#705466] dark:border-white/10 dark:bg-white/5 dark:text-[#fff3e5]"}`}><Moon className="h-4 w-4" /> ليلي {theme === "dark" && <Check className="h-4 w-4" />}</button></div></article>
        <article className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-6 shadow-[0_18px_50px_rgba(55,25,49,.05)] dark:border-white/10 dark:bg-white/[.06]"><div className="flex items-start gap-3"><IconTile tone={soundEnabled ? "teal" : "plum"}>{soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}</IconTile><div><p className="text-sm font-bold text-[#9b7b3d]">الصوت</p><h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">تنبيهات ألطف</h2><p className="mt-2 text-sm leading-6 text-[#705466] dark:text-[#fff3e5]">تحكم في نغمة اكتمال جلسة التركيز ومستوى صوتها.</p></div></div><div className="mt-4"><SettingToggle
            checked={soundEnabled}
            onChange={setSoundEnabled}
            icon={soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            title="تفعيل أصوات الجلسات"
            description="نغمة هادئة عند اكتمال جلسة التركيز."
          /></div><label className="mt-4 block text-xs font-bold text-[#705466] dark:text-[#fff3e5]">مستوى الصوت<span className="mt-2 flex items-center gap-3"><input type="range" min="0" max="100" value={soundVolume} disabled={!soundEnabled} onChange={(event) => setSoundVolume(Number(event.target.value))} className="w-full accent-[#371931] disabled:opacity-40" /><span className="w-10 text-center text-sm">{soundVolume}%</span></span></label></article>
      </section>

      <section className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-6 shadow-[0_18px_50px_rgba(55,25,49,.05)] dark:border-white/10 dark:bg-white/[.06]"><div className="flex items-start gap-3"><IconTile tone="plum"><Clock3 className="h-5 w-5" /></IconTile><div><p className="text-sm font-bold text-[#9b7b3d]">الوقت المحلي ومواقيت الصلاة</p><h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">وقتٌ يناسب مدينتك</h2><p className="mt-2 text-sm leading-6 text-[#705466] dark:text-[#fff3e5]">نستخدم المنطقة الزمنية والمدينة لحساب بداية يومك، السلسلة، وتقاريرك ومواقيت الصلاة بصورة صحيحة.</p></div></div><div className="mt-5 grid gap-4 md:grid-cols-3"><label className="text-xs font-bold text-[#705466] dark:text-[#fff3e5]">منطقتك الزمنية<select value={timezone} onChange={(event) => setTimezone(event.target.value)} className={fieldClass}>{timezoneOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label className="text-xs font-bold text-[#705466] dark:text-[#fff3e5]">مدينة الصلاة<input value={locationCity} onChange={(event) => setLocationCity(event.target.value)} placeholder="القاهرة" className={fieldClass} /></label><label className="text-xs font-bold text-[#705466] dark:text-[#fff3e5]">الدولة<input value={locationCountry} onChange={(event) => setLocationCountry(event.target.value)} placeholder="مصر" className={fieldClass} /></label></div><p className="mt-4 text-xs leading-6 text-[#705466] dark:text-[#fff3e5]">مثال: القاهرة، مصر. يمكنك استخدام زر «استخدام موقعي» داخل لوحة اليوم بدل إدخال المدينة يدويًا.</p></section>

      <section className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-6 shadow-[0_18px_50px_rgba(55,25,49,.05)] dark:border-white/10 dark:bg-white/[.06]"><div className="flex items-start gap-3"><IconTile tone="gold"><BookMarked className="h-5 w-5" /></IconTile><div><p className="text-sm font-bold text-[#9b7b3d]">وردك القرآني</p><h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">قراءة وتلاوة على مهل</h2><p className="mt-2 text-sm leading-6 text-[#705466] dark:text-[#fff3e5]">اضبط الورد من مكان واحد، وسيظهر بنفس الاختيار داخل لوحة اليوم.</p></div></div><div className="mt-6 grid gap-4 md:grid-cols-3"><label className="text-xs font-bold text-[#705466] dark:text-[#fff3e5]">نوع الورد<select value={mode} onChange={(event) => changeMode(event.target.value as Mode)} className={fieldClass}><option value="surah">بالسورة</option><option value="juz">بالجزء</option><option value="hizb">بالحزب</option></select></label><label className="text-xs font-bold text-[#705466] dark:text-[#fff3e5]">{mode === "surah" ? "السورة" : `رقم ${mode === "juz" ? "الجزء" : "الحزب"}`}<select value={targetNumber} onChange={(event) => setTargetNumber(Number(event.target.value))} className={fieldClass}>{targetOptions.map((value) => <option key={value} value={value}>{mode === "surah" ? `${value} · ${surahNames[value - 1]}` : `${value}`}</option>)}</select></label><div className="flex items-end rounded-2xl border border-dashed border-[#9b7b3d]/35 bg-[#ead9dd]/60 p-4 text-xs leading-6 text-[#705466] dark:border-[#9b7b3d]/25 dark:bg-white/[.04] dark:text-[#fff3e5]">الورد الآن مخصص للقراءة من المصحف مباشرة، دون مشغل صوت داخلي غير موثوق.</div></div><div className="mt-4"><SettingToggle
          checked={openMushaf}
          onChange={setOpenMushaf}
          icon={<BookMarked className="h-4 w-4" />}
          title="افتح المصحف تلقائيًا"
          description="يفتح المصحف مباشرة بعد حفظ الورد."
        /></div></section>

      <section className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-6 shadow-[0_18px_50px_rgba(55,25,49,.05)] dark:border-white/10 dark:bg-white/[.06]"><div className="flex items-start gap-3"><IconTile tone="plum"><Link2 className="h-5 w-5" /></IconTile><div><p className="text-sm font-bold text-[#9b7b3d]">روابطك المفضلة</p><h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">شيخك وبودكاستك في متناولك</h2><p className="mt-2 text-sm leading-6 text-[#705466] dark:text-[#fff3e5]">احفظ رابطًا موثوقًا لشيخك أو برنامجك المفضل، وافتحه مباشرة من أجزخانة دون البحث كل مرة.</p></div></div><div className="mt-6 grid gap-4 md:grid-cols-2"><div className="rounded-2xl border border-[#371931]/10 bg-[#ead9dd]/75 p-4 dark:border-white/10 dark:bg-white/[.04]"><p className="flex items-center gap-2 text-sm font-bold text-[#371931] dark:text-[#fff3e5]"><BookMarked className="h-4 w-4 text-[#9b7b3d]" /> شيخ مفضل</p><input value={favoriteSheikhName} onChange={(event) => setFavoriteSheikhName(event.target.value)} placeholder="اسم الشيخ" aria-label="اسم الشيخ المفضل" className={fieldClass} /><input type="url" value={favoriteSheikhUrl} onChange={(event) => setFavoriteSheikhUrl(event.target.value)} placeholder="https://…" aria-label="رابط الشيخ المفضل" className={fieldClass} />{favoriteSheikhUrl.trim() ? <a href={favoriteSheikhUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-[#705466] hover:text-[#371931] dark:text-[#9b7b3d]"><ExternalLink className="h-3.5 w-3.5" /> فتح الرابط المحفوظ</a> : null}</div><div className="rounded-2xl border border-[#371931]/10 bg-[#ead9dd]/75 p-4 dark:border-white/10 dark:bg-white/[.04]"><p className="flex items-center gap-2 text-sm font-bold text-[#371931] dark:text-[#fff3e5]"><Volume2 className="h-4 w-4 text-[#9b7b3d]" /> بودكاست مفضل</p><input value={favoritePodcastName} onChange={(event) => setFavoritePodcastName(event.target.value)} placeholder="اسم البودكاست" aria-label="اسم البودكاست المفضل" className={fieldClass} /><input type="url" value={favoritePodcastUrl} onChange={(event) => setFavoritePodcastUrl(event.target.value)} placeholder="https://…" aria-label="رابط البودكاست المفضل" className={fieldClass} />{favoritePodcastUrl.trim() ? <a href={favoritePodcastUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-[#705466] hover:text-[#371931] dark:text-[#9b7b3d]"><ExternalLink className="h-3.5 w-3.5" /> فتح الرابط المحفوظ</a> : null}</div></div></section>

      <PersonalProfileCard />

      <AdhanSettingsCard />

      <TelegramLinkCard />

      <ParentLinkCard />

      <PwaInstallCard />

      <ChangePasswordCard />

      <div className="sticky bottom-4 z-10 flex items-center justify-between gap-4 rounded-[1.5rem] border border-[#371931]/10 bg-[#ead9dd]/90 p-3 shadow-[0_14px_40px_rgba(55,25,49,.14)] backdrop-blur dark:border-white/10 dark:bg-[#371931]/90"><p className="hidden text-sm text-[#705466] sm:block dark:text-[#fff3e5]">{saved ? "حُفظت اختياراتك ويمكنك متابعة يومك." : "لا تنسَ حفظ التغييرات قبل المغادرة."}</p><div className="mr-auto flex items-center gap-3"><a href="/privacy" className="text-xs font-bold text-[#705466] underline">بيان الخصوصية</a><button type="button" onClick={saveAll} disabled={save.isPending || saveNotifications.isPending} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#371931] px-6 py-3 text-sm font-bold text-[#fff3e5] transition hover:-translate-y-0.5 hover:bg-[#5b334f] disabled:cursor-not-allowed disabled:opacity-50"><Save className="h-4 w-4" /> {save.isPending ? "جارٍ الحفظ…" : saved ? "تم الحفظ" : "حفظ الإعدادات"}</button></div></div>
    </>}
  </main></DashboardLayout>;
}
