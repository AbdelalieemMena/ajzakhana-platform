// Feature 7: shared resources inside a study room.
import React, { useState } from "react";
import { ExternalLink, Paperclip, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  describeResourceHost,
  guessResourceType,
  isSafeResourceUrl,
  RESOURCE_TYPE_ICONS,
  RESOURCE_TYPE_LABELS,
  RESOURCE_TYPES,
} from "@shared/resources";
import { timeAgo } from "@shared/adminActivity";

export function RoomResources({ roomId }: { roomId: number }) {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const resources = trpc.product.rooms.resources.list.useQuery({ roomId });

  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [type, setType] = useState<string>("link");

  const add = trpc.product.rooms.resources.add.useMutation({
    onSuccess: () => {
      setTitle("");
      setUrl("");
      toast.success("أُضيف المصدر");
      void utils.product.rooms.resources.list.invalidate({ roomId });
    },
    onError: (error) => toast.error(error.message),
  });
  const remove = trpc.product.rooms.resources.remove.useMutation({
    onSuccess: () => {
      toast.success("حُذف المصدر");
      void utils.product.rooms.resources.list.invalidate({ roomId });
    },
    onError: (error) => toast.error(error.message),
  });

  // Refused before the round trip as well as on the server: a resource is a
  // link other members click, so javascript: and data: never reach the form's
  // submit path either.
  const urlInvalid = url.trim().length > 0 && !isSafeResourceUrl(url);

  return (
    <div className="rounded-2xl bg-[#ead9dd]/60 p-3 dark:bg-white/5" dir="rtl">
      <p className="flex items-center gap-1 text-xs font-bold text-[#705466] dark:text-[#9b7b3d]">
        <Paperclip className="h-4 w-4" />مصادر الغرفة
      </p>

      <div className="mt-3 space-y-2">
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="اسم المصدر"
          aria-label="اسم المصدر"
          className="h-9 border-[#371931]/10 bg-white text-xs dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"
        />
        <div className="flex gap-2">
          <Input
            value={url}
            onChange={(event) => {
              setUrl(event.target.value);
              // Guessed from the URL so the student rarely has to pick.
              if (event.target.value) setType(guessResourceType(event.target.value));
            }}
            placeholder="https://…"
            aria-label="رابط المصدر"
            dir="ltr"
            className="h-9 flex-1 border-[#371931]/10 bg-white text-xs dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"
          />
          <select
            aria-label="نوع المصدر"
            value={type}
            onChange={(event) => setType(event.target.value)}
            className="h-9 rounded-md border border-[#371931]/10 bg-white px-2 text-xs dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"
          >
            {RESOURCE_TYPES.map((value) => (
              <option key={value} value={value}>{RESOURCE_TYPE_LABELS[value]}</option>
            ))}
          </select>
        </div>
        {urlInvalid ? (
          <p role="alert" className="text-[11px] font-bold text-[#8a2f38] dark:text-[#f2a7ad]">
            الرابط لازم يبدأ بـ http أو https.
          </p>
        ) : null}
        <Button
          size="sm"
          disabled={!title.trim() || !url.trim() || urlInvalid || add.isPending}
          onClick={() => add.mutate({ roomId, title, url, type: type as (typeof RESOURCE_TYPES)[number] })}
          className="h-9 w-full bg-ajzakhana-teal text-white hover:bg-ajzakhana-teal-dark"
        >
          <Plus className="ml-1 h-3.5 w-3.5" />أضف مصدر
        </Button>
      </div>

      {resources.data?.length ? (
        <ul className="mt-3 space-y-2">
          {resources.data.map((resource) => (
            <li key={resource.id} className="rounded-xl bg-white/70 p-2.5 dark:bg-white/5">
              <div className="flex items-start justify-between gap-2">
                <a
                  href={resource.url}
                  target="_blank"
                  // noopener so the opened page cannot reach back through
                  // window.opener; noreferrer so a shared study link does not
                  // leak the room's URL to whoever hosts it.
                  rel="noopener noreferrer"
                  className="min-w-0 flex-1"
                >
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#371931] dark:text-[#fff3e5]">
                    <span aria-hidden="true">{RESOURCE_TYPE_ICONS[resource.type] ?? "🔗"}</span>
                    <span className="truncate">{resource.title}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] text-[#705466] dark:text-[#ead9dd]" dir="ltr">
                    {describeResourceHost(resource.url)}
                  </span>
                </a>
                {resource.addedByUserId === user?.id ? (
                  <button
                    type="button"
                    aria-label={`حذف ${resource.title}`}
                    onClick={() => remove.mutate({ resourceId: resource.id })}
                    className="shrink-0 text-[#A33B45]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
              <p className="mt-1 text-[10px] text-[#705466] dark:text-[#ead9dd]">
                {resource.addedByName ?? "عضو"} · {timeAgo(resource.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[11px] text-[#705466] dark:text-[#ead9dd]">
          مفيش مصادر بعد. شارك أول رابط مع دفعتك.
        </p>
      )}
    </div>
  );
}

