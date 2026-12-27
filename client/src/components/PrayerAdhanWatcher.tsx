// Live in-app Adhan watcher (mounted inside DashboardLayout) + Settings card
// allowing users to enable/disable prayer notifications, choose Adhan audio vs
// gentle chime vs silent notification, request browser Notification permission,
// and test sound playback immediately.
import React, { useEffect, useRef, useState } from "react";
import { Bell, BellOff, BellRing, Check, Play, Square, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  ADHAN_PREFS_EVENT,
  type AdhanPreferences,
  type AdhanSoundMode,
  getBrowserNotificationPermission,
  markAdhanFired,
  playAdhanChime,
  playAdhanSound,
  readAdhanPreferences,
  readFiredAdhanIds,
  requestBrowserNotificationPermission,
  showAdhanBrowserNotification,
  stopAdhanAudio,
  writeAdhanPreferences,
} from "@/lib/adhanSound";
import { isWithinReminderWindow, parseClockMinutes, timeInZone } from "@shared/reminders";
import { IconTile, SettingToggle } from "@/components/ui/surface";

const PRAYER_NAMES_AR: Record<string, string> = {
  Fajr: "الفجر",
  Dhuhr: "الظهر",
  Asr: "العصر",
  Maghrib: "المغرب",
  Isha: "العشاء",
};

export function PrayerAdhanWatcher() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<AdhanPreferences>(() => readAdhanPreferences());
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  const prayerQuery = trpc.prayer.get.useQuery(undefined, {
    enabled: Boolean(user && prefs.enabled),
    staleTime: 30 * 60_000,
    refetchOnWindowFocus: false,
  });
  const notificationsQuery = trpc.notifications.get.useQuery(undefined, {
    enabled: Boolean(user && prefs.enabled),
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    const syncPrefs = (event: Event) => {
      const detail = (event as CustomEvent<AdhanPreferences>).detail;
      setPrefs(detail ?? readAdhanPreferences());
    };
    window.addEventListener(ADHAN_PREFS_EVENT, syncPrefs);
    window.addEventListener("storage", syncPrefs);
    return () => {
      window.removeEventListener(ADHAN_PREFS_EVENT, syncPrefs);
      window.removeEventListener("storage", syncPrefs);
    };
  }, []);

  useEffect(() => {
    if (!user || !prefs.enabled) return;
    const timings = prayerQuery.data?.timings;
    if (!timings?.length) return;

    const timezone =
      notificationsQuery.data?.timezone ||
      prayerQuery.data?.timezone ||
      "Africa/Cairo";
    const minutesBefore = Math.max(
      1,
      Math.min(60, notificationsQuery.data?.prayerMinutesBefore ?? 15)
    );

    const checkNow = () => {
      const currentPrefs = prefsRef.current;
      if (!currentPrefs.enabled) return;
      const now = new Date();
      const local = timeInZone(now, timezone);
      const fired = readFiredAdhanIds(local.date);

      for (const entry of timings) {
        const prayerMinutes = parseClockMinutes(entry.time);
        if (prayerMinutes === null) continue;
        const label = entry.label || PRAYER_NAMES_AR[entry.key] || entry.key;

        // 1) Exact Adhan time (0..2 min window so a 20s poll never misses it).
        const adhanId = `adhan:${entry.key}`;
        if (!fired.has(adhanId) && isWithinReminderWindow(local.minutesOfDay, prayerMinutes, 3)) {
          markAdhanFired(local.date, adhanId);
          fired.add(adhanId);
          const title = `حان الآن أذان ${label}`;
          const body = "حيّ على الصلاة — خذ استراحة قصيرة وصلِّ ثم ارجع لخطوتك بهدوء.";

          showAdhanBrowserNotification(title, body);
          void playAdhanSound(currentPrefs.soundMode, currentPrefs.volume).then((played) => {
            toast.success(title, {
              description:
                played === "blocked"
                  ? `${body} (المتصفح كتم الصوت التلقائي — اضغط لتفعيله من الإعدادات)`
                  : body,
              duration: 20_000,
              action:
                played === "adhan"
                  ? { label: "إيقاف الصوت", onClick: () => stopAdhanAudio() }
                  : { label: "حسنًا", onClick: () => undefined },
            });
          });
          return;
        }

        // 2) Pre-prayer heads-up reminder.
        if (currentPrefs.preReminder) {
          const preId = `pre:${entry.key}`;
          const preTarget = ((prayerMinutes - minutesBefore) % 1440 + 1440) % 1440;
          if (!fired.has(preId) && isWithinReminderWindow(local.minutesOfDay, preTarget, 2)) {
            markAdhanFired(local.date, preId);
            fired.add(preId);
            const title = `اقترب وقت صلاة ${label}`;
            const body = `باقي ${minutesBefore} دقيقة — استعد للوضوء والصلاة.`;

            showAdhanBrowserNotification(title, body);
            if (currentPrefs.soundMode !== "silent") {
              playAdhanChime(Math.min(60, currentPrefs.volume));
            }
            toast.info(title, { description: body, duration: 10_000 });
            return;
          }
        }
      }
    };

    checkNow();
    const timer = window.setInterval(checkNow, 20_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") checkNow();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [
    user,
    prefs.enabled,
    prayerQuery.data?.timings,
    prayerQuery.data?.timezone,
    notificationsQuery.data?.timezone,
    notificationsQuery.data?.prayerMinutesBefore,
  ]);

  return null;
}

const SOUND_MODES: ReadonlyArray<{
  id: AdhanSoundMode;
  label: string;
  desc: string;
}> = [
  { id: "adhan", label: "صوت الأذان", desc: "أذان مسجّل مع بديل هادئ تلقائي" },
  { id: "chime", label: "نغمة هادئة", desc: "نغمة مقامية لطيفة بدون إنترنت" },
  { id: "silent", label: "بدون صوت", desc: "إشعار مرئي فقط" },
];

export function AdhanSettingsCard() {
  const [prefs, setPrefs] = useState<AdhanPreferences>(() => readAdhanPreferences());
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(() =>
    getBrowserNotificationPermission()
  );
  const [testing, setTesting] = useState(false);

  const update = (patch: Partial<AdhanPreferences>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    writeAdhanPreferences(next);
  };

  const askPermission = async () => {
    const result = await requestBrowserNotificationPermission();
    setPermission(result);
    if (result === "granted") {
      toast.success("تم تفعيل إشعارات المتصفح لوقت الأذان");
      showAdhanBrowserNotification("تنبيهات أجزخانة جاهزة", "هيوصلك إشعار أول ما يحين وقت الصلاة.");
    } else if (result === "denied") {
      toast.error("الإشعارات مرفوضة من إعدادات المتصفح. اسمح بها من أيقونة القفل بجانب الرابط.");
    } else {
      toast.info("المتصفح لا يدعم إشعارات سطح المكتب هنا، لكن الإشعار الداخلي شغال.");
    }
  };

  const toggleTest = async () => {
    if (testing) {
      stopAdhanAudio();
      setTesting(false);
      return;
    }
    setTesting(true);
    const result = await playAdhanSound(
      prefs.soundMode === "silent" ? "chime" : prefs.soundMode,
      Math.max(25, prefs.volume)
    );
    if (result === "blocked") {
      toast.error("المتصفح منع تشغيل الصوت. جرّب الضغط مرة أخرى أو التأكد من صوت الجهاز.");
      setTesting(false);
      return;
    }
    toast.success(
      result === "adhan" ? "جارٍ اختبار صوت الأذان…" : "جارٍ تشغيل النغمة الهادئة…"
    );
    window.setTimeout(() => setTesting(false), result === "adhan" ? 8000 : 4200);
  };

  const permissionLabel =
    permission === "granted"
      ? "مفعّلة"
      : permission === "denied"
        ? "مرفوضة من المتصفح"
        : permission === "unsupported"
          ? "غير مدعومة"
          : "غير مفعّلة بعد";

  return (
    <section className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-6 shadow-[0_18px_50px_rgba(55,25,49,.05)] dark:border-white/10 dark:bg-white/[.06]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <IconTile tone={prefs.enabled ? "teal" : "plum"}>
            {prefs.enabled ? <BellRing className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
          </IconTile>
          <div>
            <p className="text-sm font-bold text-[#9b7b3d]">تنبيهات الصلاة والأذان</p>
            <h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">
              أذان يوقف الدنيا لحظة
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#705466] dark:text-[#ead9dd]">
              أول ما يحين وقت الصلاة وإنت فاتح أجزخانة، هيظهرلك إشعار فوري مع صوت الأذان أو نغمة هادئة —
              وتذكير لطيف قبل الصلاة للاستعداد.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void toggleTest()}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-[#371931]/15 bg-[#ead9dd] px-4 py-2.5 text-xs font-bold text-[#371931] transition hover:-translate-y-0.5 hover:border-[#9b7b3d]/50 dark:border-white/15 dark:bg-white/10 dark:text-[#fff3e5]"
        >
          {testing ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {testing ? "إيقاف الاختبار" : "اختبار الصوت"}
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <SettingToggle
          checked={prefs.enabled}
          onChange={(enabled) => update({ enabled })}
          icon={prefs.enabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          title="تفعيل تنبيه الأذان داخل الموقع"
          description="بيشتغل تلقائيًا بناءً على مدينتك المحفوظة بالأعلى."
        />
        <SettingToggle
          checked={prefs.preReminder}
          onChange={(preReminder) => update({ preReminder })}
          icon={<BellRing className="h-4 w-4" />}
          title="تذكير قبل الصلاة"
          description="ينبّهك قبل الأذان للاستعداد والوضوء بنغمة هادئة."
        />
      </div>

      <div className="mt-5">
        <p className="text-xs font-bold text-[#705466] dark:text-[#ead9dd]">نوع الصوت عند الأذان</p>
        <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
          {SOUND_MODES.map((item) => {
            const active = prefs.soundMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => update({ soundMode: item.id })}
                className={`rounded-2xl border p-3.5 text-right transition hover:-translate-y-0.5 ${
                  active
                    ? "border-[#9b7b3d] bg-[#fff3e5] text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5]"
                    : "border-[#371931]/10 bg-white/60 text-[#705466] dark:border-white/10 dark:bg-white/[.04] dark:text-[#ead9dd]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">{item.label}</span>
                  {active ? <Check className="h-4 w-4 text-[#9b7b3d]" /> : null}
                </div>
                <p className="mt-1 text-[11px] leading-5 opacity-80">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 sm:items-center">
        <label className="block text-xs font-bold text-[#705466] dark:text-[#ead9dd]">
          مستوى صوت الأذان
          <span className="mt-2 flex items-center gap-3">
            {prefs.soundMode === "silent" ? (
              <VolumeX className="h-4 w-4 shrink-0 opacity-60" />
            ) : (
              <Volume2 className="h-4 w-4 shrink-0 text-[#4e7a74]" />
            )}
            <input
              type="range"
              min="0"
              max="100"
              value={prefs.volume}
              disabled={prefs.soundMode === "silent"}
              onChange={(event) => update({ volume: Number(event.target.value) })}
              className="w-full accent-[#371931] disabled:opacity-40 dark:accent-[#d4af5a]"
            />
            <span className="w-10 text-center text-sm">{prefs.volume}%</span>
          </span>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#371931]/10 bg-[#ead9dd]/65 p-3.5 dark:border-white/10 dark:bg-white/[.04]">
          <div>
            <p className="text-xs font-bold text-[#371931] dark:text-[#fff3e5]">إشعارات المتصفح</p>
            <p className="mt-0.5 text-[11px] text-[#705466] dark:text-[#ead9dd]">
              الحالة: {permissionLabel}
            </p>
          </div>
          {permission !== "granted" && permission !== "unsupported" ? (
            <button
              type="button"
              onClick={() => void askPermission()}
              className="rounded-full bg-[#371931] px-4 py-2 text-xs font-bold text-[#fff3e5] transition hover:bg-[#5b334f] dark:bg-[#9b7b3d] dark:text-[#2a1525]"
            >
              تفعيل الإشعارات
            </button>
          ) : null}
        </div>
      </div>

      <p className="mt-4 rounded-2xl border border-dashed border-[#9b7b3d]/35 bg-[#fff3e5]/60 p-3.5 text-xs leading-6 text-[#705466] dark:border-[#9b7b3d]/30 dark:bg-white/[.03] dark:text-[#ead9dd]">
        <strong>وإنت قافل الموبايل أو المتصفح:</strong> تذكيرات قبل الصلاة ووقت الأذان بتوصلك تلقائيًا عبر
        بوت Telegram بمجرد ربط حسابك بالأسفل وحفظ مدينتك بالأعلى. (المتصفحات تمنع تشغيل الصوت التلقائي
        بعد إغلاق الصفحة، لذلك بوت Telegram هو الحل المضمون وقتها.)
      </p>
    </section>
  );
}
