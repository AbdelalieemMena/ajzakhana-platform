// Feature 5: the weekly university timetable.
import React, { useState } from "react";
import { MapPin, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IconTile, SectionGroup, StatusPill, Surface } from "@/components/ui/surface";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { adaptSidebarLabel, resolveUserExperience } from "@shared/userExperience";
import {
  cairoWeekday,
  formatSlotTime,
  isInvalidRange,
  SLOT_TYPE_ICONS,
  SLOT_TYPE_LABELS,
  SLOT_TYPES,
  WEEK_ORDER,
  WEEKDAY_LABELS,
} from "@shared/schedule";

export default function Schedule() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const week = trpc.product.schedule.getWeek.useQuery(undefined, { enabled: Boolean(user) });
  const academic = trpc.profile.getAcademic.useQuery(undefined, { enabled: Boolean(user) });
  const experience = resolveUserExperience(
    academic.data as { userCategory?: string | null; studentLevel?: string | null } | null | undefined
  );
  const pageTitle = adaptSidebarLabel(experience, "/schedule", "الجدول الجامعي");
  const today = cairoWeekday();

  const [dayOfWeek, setDayOfWeek] = useState(String(today));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:30");
  const [subject, setSubject] = useState("");
  const [location, setLocation] = useState("");
  const [type, setType] = useState<string>("lecture");

  const refresh = () => {
    void utils.product.schedule.getWeek.invalidate();
    void utils.product.schedule.getTodayClasses.invalidate();
  };
  const addSlot = trpc.product.schedule.addSlot.useMutation({
    onSuccess: () => { setSubject(""); setLocation(""); toast.success("أُضيفت المحاضرة"); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const deleteSlot = trpc.product.schedule.deleteSlot.useMutation({
    onSuccess: () => { toast.success("حُذفت"); refresh(); },
    onError: (e) => toast.error(e.message),
  });

  // Checked here as well as on the server, so the button explains itself
  // rather than the form failing after a round trip.
  const rangeInvalid = isInvalidRange(startTime, endTime);

  return (
    <DashboardLayout>
      <main dir="rtl" className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <header>
          <p className="section-kicker text-sm font-bold text-[#9b7b3d]">جدولك</p>
          <h1 className="mt-1 font-display text-4xl text-[#371931] dark:text-[#fff3e5]">{pageTitle}</h1>
          <p className="mt-2 text-sm leading-7 text-[#705466] dark:text-[#ead9dd]">
            محاضرات النهارده بتظهر في لوحة اليوم كمان.
          </p>
        </header>

        <Surface>
          <div className="flex items-start gap-3">
            <IconTile tone="teal"><Plus className="h-5 w-5" /></IconTile>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">محاضرة جديدة</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <label className="text-xs font-bold text-[#705466] dark:text-[#ead9dd]">
                  اليوم
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-[#371931]/12 bg-white px-2 text-sm dark:border-white/15 dark:bg-white/10 dark:text-[#fff3e5]"
                  >
                    {WEEK_ORDER.map((day) => (
                      <option className="text-[#371931]" key={day} value={day}>{WEEKDAY_LABELS[day]}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-bold text-[#705466] dark:text-[#ead9dd]">
                  من
                  <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="mt-1 dark:[color-scheme:dark]" />
                </label>
                <label className="text-xs font-bold text-[#705466] dark:text-[#ead9dd]">
                  إلى
                  <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="mt-1 dark:[color-scheme:dark]" />
                </label>
                <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="المادة" aria-label="المادة" />
                <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="القاعة (اختياري)" aria-label="القاعة" />
                <select
                  aria-label="النوع"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="h-10 rounded-xl border border-[#371931]/12 bg-white px-2 text-sm dark:border-white/15 dark:bg-white/10 dark:text-[#fff3e5]"
                >
                  {SLOT_TYPES.map((t) => <option className="text-[#371931]" key={t} value={t}>{SLOT_TYPE_LABELS[t]}</option>)}
                </select>
              </div>
              {rangeInvalid ? (
                <p role="alert" className="mt-2 text-xs font-bold text-[#8a2f38] dark:text-[#f2a7ad]">
                  وقت النهاية لازم يكون بعد وقت البداية.
                </p>
              ) : null}
              <Button
                disabled={!subject.trim() || rangeInvalid || addSlot.isPending}
                onClick={() => addSlot.mutate({
                  dayOfWeek: Number(dayOfWeek),
                  startTime, endTime, subject,
                  location: location || null,
                  type: type as (typeof SLOT_TYPES)[number],
                })}
                className="mt-3 bg-[#371931] text-[#fff3e5] hover:bg-[#5b334f]"
              >
                إضافة
              </Button>
            </div>
          </div>
        </Surface>

        <SectionGroup label="الأسبوع">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {WEEK_ORDER.map((day) => {
              const entry = week.data?.find((d) => d.dayOfWeek === day);
              const isToday = day === today;
              return (
                <Surface key={day} className={isToday ? "ring-2 ring-ajzakhana-teal/50" : ""}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">{WEEKDAY_LABELS[day]}</h3>
                    {isToday ? <StatusPill tone="teal">النهارده</StatusPill> : null}
                  </div>
                  {entry?.slots.length ? (
                    <ul className="mt-2 space-y-1.5">
                      {entry.slots.map((slot) => (
                        <li key={slot.id} className="rounded-xl bg-[#ead9dd]/60 p-2 text-xs dark:bg-white/5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="min-w-0">
                              <span className="block font-bold text-[#371931] dark:text-[#fff3e5]">
                                {SLOT_TYPE_ICONS[slot.type] ?? "📚"} {slot.subject}
                              </span>
                              <span className="mt-0.5 block text-[#705466] dark:text-[#ead9dd]">
                                {formatSlotTime(slot.startTime)} – {formatSlotTime(slot.endTime)}
                              </span>
                              {slot.location ? (
                                <span className="mt-0.5 flex items-center gap-1 text-[#705466] dark:text-[#ead9dd]">
                                  <MapPin className="h-3 w-3" />{slot.location}
                                </span>
                              ) : null}
                            </span>
                            <button
                              type="button"
                              aria-label={`حذف ${slot.subject}`}
                              onClick={() => deleteSlot.mutate({ slotId: slot.id })}
                              className="shrink-0 text-[#A33B45]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-[#705466] dark:text-[#ead9dd]">مفيش محاضرات.</p>
                  )}
                </Surface>
              );
            })}
          </div>
        </SectionGroup>
      </main>
    </DashboardLayout>
  );
}
