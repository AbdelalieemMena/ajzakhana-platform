// In-app "What's New" notification bell + one-time toast announcer.
// Whenever a new entry is added at the top of shared/changelog.ts, every user
// sees the unread dot/count on the bell and a gentle toast linking to it.
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bell, CheckCheck, ChevronLeft, Sparkles, X } from "lucide-react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import {
  APP_UPDATES,
  countUnreadUpdates,
  getLatestUnreadUpdate,
  parseSeenUpdateIds,
  UPDATES_SEEN_KEY,
  type AppUpdateBadge,
} from "@shared/changelog";

function storageKey(userId?: number | null): string {
  return userId ? `${UPDATES_SEEN_KEY}:${userId}` : UPDATES_SEEN_KEY;
}

function toastedKey(userId?: number | null): string {
  return userId ? `${UPDATES_SEEN_KEY}-toasted:${userId}` : `${UPDATES_SEEN_KEY}-toasted`;
}

function readSeenIds(userId?: number | null): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    return parseSeenUpdateIds(window.localStorage.getItem(storageKey(userId)));
  } catch {
    return new Set();
  }
}

function writeSeenIds(userId: number | null | undefined, ids: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(Array.from(ids)));
  } catch {
    /* storage may be unavailable */
  }
}

const BADGE_STYLE: Record<AppUpdateBadge, string> = {
  "جديد": "bg-[#4e7a74] text-[#fff3e5]",
  "تحديث": "bg-[#9b7b3d] text-[#fff3e5]",
  "إصلاح": "bg-[#5b334f] text-[#fff3e5]",
};

export function WhatsNewBell({
  userId,
  collapsed = false,
  compact = false,
}: {
  userId?: number | null;
  collapsed?: boolean;
  compact?: boolean;
}) {
  const [, setLocation] = useLocation();
  const [open, setOpen] = useState(false);
  const [seenIds, setSeenIds] = useState<Set<string>>(() => readSeenIds(userId));
  const toastFiredRef = useRef<string | null>(null);

  useEffect(() => {
    setSeenIds(readSeenIds(userId));
  }, [userId]);

  const unreadCount = countUnreadUpdates(seenIds);

  // Fire a single gentle toast for the newest unseen update so users hear about
  // new features right away even without clicking the bell.
  useEffect(() => {
    if (typeof window === "undefined" || !userId) return;
    const latest = getLatestUnreadUpdate(seenIds);
    if (!latest) return;
    if (toastFiredRef.current === latest.id) return;
    try {
      const lastToasted = window.localStorage.getItem(toastedKey(userId));
      if (lastToasted === latest.id) return;
      window.localStorage.setItem(toastedKey(userId), latest.id);
    } catch {
      /* ignore storage errors */
    }
    toastFiredRef.current = latest.id;
    const timer = window.setTimeout(() => {
      toast.info(`تحديث جديد: ${latest.title}`, {
        description: latest.summary,
        duration: 8000,
        action: {
          label: latest.ctaLabel ?? "شوفها",
          onClick: () => {
            const next = new Set(seenIds);
            next.add(latest.id);
            setSeenIds(next);
            writeSeenIds(userId, next);
            setLocation(latest.href.split("#")[0]);
          },
        },
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [userId, seenIds, setLocation]);

  const markAllRead = () => {
    const next = new Set(seenIds);
    for (const item of APP_UPDATES) next.add(item.id);
    setSeenIds(next);
    writeSeenIds(userId, next);
  };

  const openEntry = (id: string, href: string) => {
    const next = new Set(seenIds);
    next.add(id);
    setSeenIds(next);
    writeSeenIds(userId, next);
    setOpen(false);
    const [path, hash] = href.split("#");
    setLocation(path);
    if (hash) {
      window.setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };

  return (
    <>
      {compact || collapsed ? (
        <button
          type="button"
          data-tour-id={compact ? undefined : "updates-bell"}
          onClick={() => setOpen(true)}
          aria-label={`التحديثات الجديدة (${unreadCount})`}
          title="تحديثات أجزخانة الجديدة"
          className={`relative grid place-items-center rounded-xl border border-[#371931]/10 bg-white/75 text-[#371931] shadow-sm transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5] ${
            compact ? "h-10 w-10 shrink-0" : "mx-auto mb-1 h-9 w-9"
          }`}
        >
          <Bell className="h-4 w-4 text-[#9b7b3d] dark:text-[#d4af5a]" />
          {unreadCount > 0 ? (
            <span className="absolute -top-1 -left-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#8a2f38] px-1 text-[9px] font-bold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : null}
        </button>
      ) : (
        <button
          type="button"
          data-tour-id="updates-bell"
          onClick={() => setOpen(true)}
          className="mb-1 flex w-full items-center justify-between gap-2 rounded-2xl border border-[#371931]/10 bg-white/70 px-3 py-2 text-xs font-bold text-[#5b334f] transition hover:border-[#9b7b3d]/50 hover:bg-white dark:border-white/10 dark:bg-white/10 dark:text-[#ead9dd]"
        >
          <span className="inline-flex items-center gap-2">
            <Bell className="h-3.5 w-3.5 text-[#9b7b3d]" />
            التحديثات والمزايا
          </span>
          {unreadCount > 0 ? (
            <span className="rounded-full bg-[#8a2f38] px-2 py-0.5 text-[10px] font-bold text-white">
              {unreadCount} جديد
            </span>
          ) : (
            <span className="text-[10px] opacity-65">الكل مقروء</span>
          )}
        </button>
      )}

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-[145] grid place-items-center bg-[#1c0c19]/65 p-4 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-label="تحديثات أجزخانة الجديدة"
              dir="rtl"
              onClick={() => setOpen(false)}
            >
              <div
                className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-[2rem] border border-[#d4af5a]/30 bg-[#fffaf4] text-[#371931] shadow-[0_28px_90px_rgba(0,0,0,.5)] dark:bg-[#241021] dark:text-[#fff3e5]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-3 border-b border-[#371931]/10 bg-[#371931] px-5 py-4 text-[#fff3e5] dark:border-white/10">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-[#d4af5a]">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="font-display text-2xl leading-tight">الجديد في أجزخانة</h2>
                      <p className="text-[11px] text-[#ead9dd]">
                        كل ميزة أو تحديث جديد بيوصلك هنا فورًا.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="inline-flex items-center gap-1 rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-bold text-[#d4af5a] transition hover:bg-white/10"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        تعليم الكل كمقروء
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="إغلاق"
                      className="grid h-8 w-8 place-items-center rounded-full text-[#ead9dd] hover:bg-white/10"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <ul className="tour-no-scrollbar flex-1 space-y-2.5 overflow-y-auto p-4 sm:p-5">
                  {APP_UPDATES.map((entry) => {
                    const isUnread = !seenIds.has(entry.id);
                    return (
                      <li key={entry.id}>
                        <button
                          type="button"
                          onClick={() => openEntry(entry.id, entry.href)}
                          className={`group flex w-full flex-col gap-2 rounded-2xl border p-4 text-right transition hover:-translate-y-0.5 ${
                            isUnread
                              ? "border-[#d4af5a]/50 bg-[#ead9dd]/75 dark:border-[#d4af5a]/45 dark:bg-white/[.09]"
                              : "border-[#371931]/10 bg-white/65 dark:border-white/10 dark:bg-white/[.04]"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${BADGE_STYLE[entry.badge]}`}>
                                {entry.badge}
                              </span>
                              {isUnread ? (
                                <span className="h-2 w-2 rounded-full bg-[#8a2f38]" aria-label="غير مقروء" />
                              ) : null}
                              <strong className="text-sm text-[#371931] dark:text-[#fff3e5]">
                                {entry.title}
                              </strong>
                            </div>
                            <span className="text-[10px] text-[#705466] dark:text-[#ead9dd]/70">
                              {entry.date}
                            </span>
                          </div>
                          <p className="text-xs leading-6 text-[#705466] dark:text-[#ead9dd]">
                            {entry.summary}
                          </p>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9b7b3d] group-hover:-translate-x-0.5 transition">
                            {entry.ctaLabel ?? "افتح الميزة"}
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
