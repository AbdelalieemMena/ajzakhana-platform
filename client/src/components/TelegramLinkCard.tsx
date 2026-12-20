// "ربط Telegram" — the student's side of account linking and delivery switcher.
//
// Lets each student pick where reminders go:
//   - "in_app": individual notifications inside Ajzakhana only (no Telegram).
//   - "bot": private DM with @ajzakhana_bot (not the community group).
//   - "room": a room's linked Telegram group (requires owner/leader approval).
//
// The deep link is minted on click, not rendered into the HTML. A deep link is
// a live credential for fifteen minutes.
import React, { useState } from "react";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { SettingToggle } from "@/components/ui/surface";

type DeliveryMode = "in_app" | "bot" | "room";

const MODE_OPTIONS: ReadonlyArray<{
  value: DeliveryMode;
  title: string;
  description: string;
}> = [
  {
    value: "in_app",
    title: "فردي (داخل أجزخانة)",
    description: "إشعاراتك فردية جوه جرس أجزخانة فقط، بدون أي رسائل على Telegram.",
  },
  {
    value: "bot",
    title: "البوت (محادثة خاصة)",
    description: "رسائل وتذكيرات خاصة بيك مع بوت أجزخانة، مش في جروب الكميونتي.",
  },
  {
    value: "room",
    title: "غرفة (بموافقة القائد)",
    description: "توصّل رسائلك لجروب الغرفة بعد موافقة صاحب الغرفة أو قائدها.",
  },
];

export function TelegramLinkCard() {
  const utils = trpc.useUtils();
  const status = trpc.business.telegram.status.useQuery();
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);

  const createLink = trpc.business.telegram.createLink.useMutation({
    onSuccess: (data) => {
      if (!data?.url) return;
      setPendingUrl(data.url);
      window.open(data.url, "_blank", "noopener,noreferrer");
    },
    onError: (error) => toast.error(error.message),
  });

  const setDeliveryMode = trpc.business.telegram.setDeliveryMode.useMutation({
    onSuccess: (result) => {
      if (result.deliveryMode === "room") {
        toast.success(
          result.roomApproval === "approved"
            ? "تم تحويل رسائلك لجروب الغرفة"
            : "تم إرسال طلبك لقائد الغرفة للموافقة"
        );
      } else if (result.deliveryMode === "in_app") {
        toast.success("رسائلك الآن فردية داخل أجزخانة فقط");
      } else {
        toast.success("رسائلك الآن عبر محادثتك الخاصة مع البوت");
      }
      void utils.business.telegram.status.invalidate();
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
  const mode: DeliveryMode = status.data?.deliveryMode ?? "bot";
  const rooms = status.data?.rooms ?? [];
  const targetRoomId = status.data?.targetRoomId ?? null;
  const approval = status.data?.roomApproval ?? "none";

  const chooseMode = (nextMode: DeliveryMode) => {
    if (nextMode === "room") {
      const preferredRoomId = targetRoomId ?? rooms[0]?.id ?? null;
      if (!preferredRoomId) {
        toast.error("انضم لغرفة مذاكرة أولًا قبل اختيار وضع الغرفة.");
        return;
      }
      setDeliveryMode.mutate({ mode: "room", roomId: preferredRoomId });
      return;
    }
    setDeliveryMode.mutate({ mode: nextMode, roomId: null });
  };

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
          <p className="text-sm font-bold text-[#9b7b3d]">مسار التذكيرات</p>
          <h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">Telegram والتنبيهات</h2>
          <p className="mt-2 text-sm leading-6 text-[#705466] dark:text-[#fff3e5]">
            اختر بنفسك مكان وصول رسائلك وتذكيراتك: فردي داخل أجزخانة، أو في محادثتك الخاصة مع البوت، أو في جروب غرفة بعد موافقة قائدها.
          </p>
        </div>
      </div>

      {status.isLoading ? (
        <p className="mt-5 text-sm text-[#705466]">جارٍ التحقق…</p>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="طريقة وصول رسائل Telegram">
            {MODE_OPTIONS.map((option) => {
              const active = mode === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={setDeliveryMode.isPending}
                  onClick={() => chooseMode(option.value)}
                  className={`rounded-2xl border p-3 text-right transition ${
                    active
                      ? "border-ajzakhana-teal bg-ajzakhana-teal/10 text-[#371931] dark:border-ajzakhana-teal-dark dark:bg-ajzakhana-teal-dark/20 dark:text-[#fff3e5]"
                      : "border-[#371931]/10 bg-white/60 text-[#705466] hover:border-[#9b7b3d]/50 dark:border-white/10 dark:bg-white/5 dark:text-[#ead9dd]"
                  }`}
                >
                  <p className="text-sm font-bold">{option.title}</p>
                  <p className="mt-1 text-[11px] leading-5 opacity-85">{option.description}</p>
                </button>
              );
            })}
          </div>

          {mode === "room" ? (
            <div className="space-y-2 rounded-2xl bg-[#ead9dd]/70 p-4 dark:bg-white/10">
              <label className="block text-xs font-bold text-[#371931] dark:text-[#fff3e5]">
                اختر الغرفة
                <select
                  value={targetRoomId ?? ""}
                  disabled={setDeliveryMode.isPending || rooms.length === 0}
                  onChange={(event) => {
                    const nextId = Number(event.target.value);
                    if (Number.isInteger(nextId) && nextId > 0) {
                      setDeliveryMode.mutate({ mode: "room", roomId: nextId });
                    }
                  }}
                  className="mt-2 w-full rounded-xl border border-[#371931]/12 bg-white px-3 py-2 text-sm text-[#371931] outline-none focus:border-ajzakhana-teal dark:border-white/10 dark:bg-[#371931] dark:text-[#fff3e5]"
                >
                  {rooms.length === 0 ? (
                    <option value="">لا توجد غرف بعد</option>
                  ) : null}
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.title} {room.telegramLinked ? "(Telegram مربوط)" : "(غير مربوط بجروب بعد)"}
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-xs leading-6 text-[#5b334f] dark:text-[#ead9dd]">
                {approval === "approved"
                  ? "✅ معتمد من قائد الغرفة — رسائلك تصل لجروب الغرفة عند ربطه بـ Telegram."
                  : approval === "pending"
                    ? "⏳ في انتظار موافقة صاحب الغرفة أو قائدها. لن تصل أي رسالة للجروب قبل الموافقة."
                    : approval === "rejected"
                      ? "⚠️ رفض قائد الغرفة الطلب. يمكنك اختيار غرفة أخرى أو التحويل للبوت الخاص."
                      : "اختر غرفة لإرسال طلب موافقة لقائدها."}
              </p>
              <p className="text-[11px] leading-5 text-[#705466] dark:text-[#ead9dd]">
                عند الموافقة، سيظهر اسمك الأول مع التذكير داخل جروب الغرفة. للخصوصية الكاملة اختر «البوت» أو «فردي».
              </p>
            </div>
          ) : null}

          {linked ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#ead9dd] p-4 dark:bg-white/10">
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
          ) : mode === "bot" ? (
            <div className="space-y-3">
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

              <p className="rounded-xl bg-[#ead9dd]/70 px-3 py-2 text-[11px] leading-5 text-[#5b334f] dark:bg-white/5 dark:text-[#fff3e5]">
                بالربط، اسمك وعدد أيام سلسلتك ممكن يظهروا في لوحة أبطال الأسبوع داخل جروب أجزخانة على
                Telegram. تقدر تفك الربط في أي وقت من هنا.
              </p>
            </div>
          ) : null}

          {linked || mode === "room" ? (
            <div className="space-y-2">
              <SettingToggle
                checked={status.data?.dailyMessage !== false}
                onChange={(next) => setDaily.mutate({ enabled: next })}
                title="رسالة الصباح اليومية"
                description={
                  mode === "room"
                    ? "تصل لجروب الغرفة بعد موافقة القائد."
                    : "كل يوم الصبح في محادثتك الخاصة مع البوت، مش في جروب الكميونتي."
                }
              />
              {linked ? (
                <SettingToggle
                  checked={status.data?.weeklyReport !== false}
                  onChange={(next) => setWeekly.mutate({ enabled: next })}
                  title="تقرير أسبوعي خاص"
                  description="كل جمعة، رسالة خاصة بإحصائيات أسبوعك على البوت. تقدر توقّفها من هنا."
                />
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
