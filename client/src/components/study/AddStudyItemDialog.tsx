import React, { FormEvent, useState } from "react";
import { Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DEFAULT_LECTURE_TARGET_MINUTES } from "@shared/lectureProgress";

type ItemType = "lecture" | "exam";

export function AddStudyItemDialog({
  subjectTitle,
  pending,
  triggerLabel = "أضف محاضرة",
  onCreate,
}: {
  subjectTitle: string;
  pending?: boolean;
  triggerLabel?: string;
  onCreate: (input: {
    title: string;
    itemType: ItemType;
    scheduledFor: Date | null;
    targetMinutes: number;
  }) => Promise<unknown> | void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [itemType, setItemType] = useState<ItemType>("lecture");
  const [scheduledDate, setScheduledDate] = useState("");
  const [targetMinutes, setTargetMinutes] = useState(String(DEFAULT_LECTURE_TARGET_MINUTES));

  const reset = () => {
    setTitle("");
    setItemType("lecture");
    setScheduledDate("");
    setTargetMinutes(String(DEFAULT_LECTURE_TARGET_MINUTES));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length < 2) return;
    const parsedTarget = Number(targetMinutes);
    const scheduled = scheduledDate ? new Date(`${scheduledDate}T12:00:00`) : null;
    if (scheduled && Number.isNaN(scheduled.getTime())) return;
    try {
      await onCreate({
        title: trimmed,
        itemType,
        scheduledFor: scheduled,
        targetMinutes:
          Number.isFinite(parsedTarget) && parsedTarget >= 15
            ? Math.min(600, Math.round(parsedTarget))
            : DEFAULT_LECTURE_TARGET_MINUTES,
      });
      reset();
      setOpen(false);
    } catch {
      // Keep the dialog open with the user's input when saving fails.
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#371931] px-4 py-2.5 text-sm font-bold text-[#fff3e5] transition hover:-translate-y-0.5"
        >
          <Plus className="h-4 w-4" />
          {triggerLabel}
        </button>
      </DialogTrigger>
      <DialogContent
        dir="rtl"
        className="border-[#371931]/12 bg-[#fff3e5] text-[#371931] sm:max-w-md dark:border-white/10 dark:bg-[#371931] dark:text-[#fff3e5]"
      >
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader className="text-right">
            <DialogTitle className="font-display text-2xl">محاضرة جديدة</DialogTitle>
            <DialogDescription className="text-[#705466] dark:text-[#ead9dd]">
              أضف عنصرًا إلى {subjectTitle}، وحدّد وقتًا مستهدفًا إن كانت محاضرة.
            </DialogDescription>
          </DialogHeader>
          <label className="block text-sm font-bold">
            العنوان
            <input
              value={title}
              onChange={event => setTitle(event.target.value)}
              placeholder="محاضرة الجهاز العصبي"
              className="mt-2 w-full rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2.5 text-sm outline-none dark:border-white/10 dark:bg-[#4a2a42] dark:text-[#fff3e5]"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-bold">
              النوع
              <select
                value={itemType}
                onChange={event => setItemType(event.target.value as ItemType)}
                className="mt-2 w-full rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2.5 text-sm dark:border-white/10 dark:bg-[#4a2a42] dark:text-[#fff3e5]"
              >
                <option value="lecture">محاضرة</option>
                <option value="exam">اختبار</option>
              </select>
            </label>
            <label className="block text-sm font-bold">
              الموعد (اختياري)
              <input
                type="date"
                value={scheduledDate}
                onChange={event => setScheduledDate(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2.5 text-sm dark:border-white/10 dark:bg-[#4a2a42] dark:text-[#fff3e5]"
              />
            </label>
          </div>
          {itemType === "lecture" ? (
            <label className="block text-sm font-bold">
              الوقت المستهدف بالدقائق
              <input
                type="number"
                min={15}
                max={600}
                value={targetMinutes}
                onChange={event => setTargetMinutes(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2.5 text-sm outline-none dark:border-white/10 dark:bg-[#4a2a42] dark:text-[#fff3e5]"
              />
            </label>
          ) : null}
          <DialogFooter className="sm:justify-start">
            <button
              type="submit"
              disabled={pending || title.trim().length < 2}
              className="min-h-11 rounded-full bg-[#371931] px-5 py-2.5 text-sm font-bold text-[#fff3e5] disabled:opacity-50 dark:bg-[#9b7b3d] dark:text-[#371931]"
            >
              حفظ العنصر
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
