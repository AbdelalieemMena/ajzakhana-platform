// "ربط Telegram" — the student's side of account linking.
//
// The link is minted on click, not rendered into the page. A deep link is a
// live credential for fifteen minutes: putting it in the HTML would leave it in
// the scrollback of any screen-share and in the browser cache of a shared
// campus machine.
import React, { useState } from "react";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { SettingToggle } from "@/components/ui/surface";

export function TelegramLinkCard() {
  const utils = trpc.useUtils();
  const status = trpc.business.telegram.status.useQuery();
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);

  const createLink = trpc.business.telegram.createLink.useMutation({
    onSuccess: (data) => {
      if (!data?.url) return;
      setPendingUrl(data.url);
      // Opened from inside the click handler so the browser treats it as
      // user-initiated rather than a popup.
      window.open(data.url, "_blank", "noopener,noreferrer");
    },
    onError: (error) => toast.error(error.message),
  });

  const setDaily = trpc.business.telegram.setDailyMessage.useMutation({
    onSuccess: () => void utils.business.telegram.status.invalidate(),
    onError: (error) => toast.error(error.message),
  });

  const setWeekly = trpc.business.telegram.setWeeklyReport.useMutation({
    onSuccess: () => void utils.business.telegram.status.invalidate(),
    onError: (error) => toast.error(error.message),
  });

  const unlink = trpc.business.telegram.unlink.useMutation({
    onSuccess: () => {
      setPendingUrl(null);
      toast.success("فُكّ ربط Telegram");
      void utils.business.telegram.status.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const linked = status.data?.linked === true;

  return (
    <section
      className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-6 dark:border-white/10 dark:bg-white/[.06]"
      dir="rtl"
    >
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-ajzakhana-teal text-white">
          <Send className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-bold text-[#9b7b3d]">تذكير يومي</p>
          <h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">ربط Telegram</h2>
          <p className="mt-2 text-sm leading-6 text-[#705466] dark:text-[#fff3e5]">
            اربط حسابك تستقبل رسالة الصباح، وتذكيرات التركيز والصلاة والامتحانات، وتقريرًا أسبوعيًا في <strong>محادثتك الخاصة</strong> مع البوت (مش جروب الكميونتي)، وتقدر تسأله عن سلسلتك بأمر /me.
          </p>
        </div>
      </div>

      {status.isLoading ? (
        <p className="mt-5 text-sm text-[#705466]">جارٍ التحقق…</p>
      ) : linked ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#ead9dd] p-4 dark:bg-white/10">
          <p className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">✅ حسابك مربوط بـ Telegram</p>
          <button
            type="button"
            disabled={unlink.isPending}
            onClick={() => unlink.mutate()}
            className="rounded-full border border-[#A33B45]/40 px-4 py-2 text-xs font-bold text-[#A33B45]"
          >
            {unlink.isPending ? "جارٍ الفك…" : "فك الربط"}
          </button>
        </div>
      ) : null}

      {linked ? (
        <div className="mt-3 space-y-2">
          <SettingToggle
            checked={status.data?.dailyMessage !== false}
            onChange={(next) => setDaily.mutate({ enabled: next })}
            title="رسالة الصباح الخاصة"
            description="كل يوم الصبح في محادثتك الخاصة مع البوت، مش في جروب الكميونتي."
          />
          <SettingToggle
            checked={status.data?.weeklyReport !== false}
            onChange={(next) => setWeekly.mutate({ enabled: next })}
            title="تقرير أسبوعي"
            description="كل جمعة، رسالة خاصة بإحصائيات أسبوعك. تقدر توقّفها من هنا."
          />
        </div>
      ) : null}

      {status.isLoading || linked ? null : (
        <div className="mt-5 space-y-3">
          <button
            type="button"
            disabled={createLink.isPending}
            onClick={() => createLink.mutate()}
            className="inline-flex items-center gap-2 rounded-lg bg-ajzakhana-teal px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-ajzakhana-teal-dark disabled:opacity-60"
          >
            <span>{createLink.isPending ? "جارٍ التجهيز…" : "اربط على Telegram"}</span>
            <span aria-hidden="true">←</span>
          </button>

          {pendingUrl ? (
            <p className="text-xs leading-6 text-[#705466] dark:text-[#fff3e5]">
              لو التطبيق مفتحش،{" "}
              <a href={pendingUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">
                افتح الرابط يدويًا
              </a>{" "}
              — صالح ١٥ دقيقة ومرة واحدة بس.
            </p>
          ) : null}

          {/* Consent, stated before the link is made rather than after. The
              leaderboard names only students who linked, so this line is the
              basis on which their name may appear in the group at all. */}
          <p className="rounded-xl bg-[#ead9dd]/70 px-3 py-2 text-[11px] leading-5 text-[#5b334f] dark:bg-white/5 dark:text-[#fff3e5]">
            بالربط، اسمك وعدد أيام سلسلتك ممكن يظهروا في لوحة أبطال الأسبوع داخل جروب أجزخانة على
            Telegram. تقدر تفك الربط في أي وقت من هنا.
          </p>
        </div>
      )}
    </section>
  );
}
