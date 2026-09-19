import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import {
  ALERT_SOUND_URL,
  alertStorageKey,
  mergeSeen,
  unseenAlerts,
  type AlertItem,
  type AlertScope,
} from "@shared/alerts";

// One bell for both surfaces, parameterised by what it watches: the admin
// passes the pending queue, the student passes their own order and grant.
//
// In-app only. The sound plays while this tab is open and never leaves it —
// no service worker push, no OS notification, no provider (NFR-CST-01). If the
// tab is closed, nobody is alerted, and that is the accepted trade-off.

function readStored(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function writeStored(key: string, value: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // A private window or blocked storage only costs us the memory of what was
    // already seen; the bell still works for this session.
  }
}

export default function AlertBell({
  scope,
  viewerId,
  items,
  label,
  emptyLabel,
  onOpen,
}: {
  scope: AlertScope;
  viewerId: number | string;
  items: AlertItem[];
  label: string;
  emptyLabel: string;
  onOpen: () => void;
}) {
  const seenKey = alertStorageKey(scope, viewerId, "seen");
  const mutedKey = alertStorageKey(scope, viewerId, "muted");
  const [seenIds, setSeenIds] = useState<string[]>(() => readStored(seenKey));
  const [muted, setMuted] = useState<boolean>(() => readStored(mutedKey).includes("1"));
  const announced = useRef(new Set<string>());

  const unseen = useMemo(() => unseenAlerts(items, seenIds), [items, seenIds]);

  const play = useCallback(() => {
    if (muted || typeof Audio === "undefined") return;
    try {
      const audio = new Audio(ALERT_SOUND_URL);
      audio.volume = 1;
      // A browser may refuse to play before the page has been interacted with.
      // Nothing to recover: the badge still says there is something waiting.
      void audio.play().catch(() => undefined);
    } catch {
      // No audio device, or the asset is unavailable offline.
    }
  }, [muted]);

  useEffect(() => {
    const fresh = unseen.filter((item) => !announced.current.has(item.id));
    if (!fresh.length) return;
    for (const item of fresh) announced.current.add(item.id);
    play();
  }, [unseen, play]);

  const clearAndOpen = () => {
    const next = mergeSeen(seenIds, items);
    setSeenIds(next);
    writeStored(seenKey, next);
    onOpen();
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    writeStored(mutedKey, next ? ["1"] : []);
  };

  const count = unseen.length;
  const title = count ? `${label}: ${count}` : emptyLabel;

  return (
    <div className="flex items-center gap-1" dir="rtl">
      <button
        type="button"
        onClick={clearAndOpen}
        aria-label={title}
        title={title}
        data-alert-count={count}
        className={`relative inline-flex h-10 w-10 items-center justify-center rounded-xl border transition ${
          count ? "border-[#9b7b3d] bg-[#9b7b3d]/15 text-[#371931] animate-pulse" : "border-[#371931]/10 bg-[#FAF7F8] text-[#705466]"
        }`}
      >
        <Bell className="h-4 w-4" />
        {count ? (
          <span className="absolute -top-1 -left-1 min-w-[1.25rem] rounded-full bg-[#B3261E] px-1 text-[11px] font-bold leading-5 text-white">
            {count}
          </span>
        ) : null}
      </button>
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? "تشغيل صوت التنبيه" : "كتم صوت التنبيه"}
        title={muted ? "تشغيل صوت التنبيه" : "كتم صوت التنبيه"}
        aria-pressed={muted}
        className="inline-flex h-10 w-9 items-center justify-center rounded-xl border border-[#371931]/10 bg-[#FAF7F8] text-[#705466] transition"
      >
        {muted ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
      </button>
    </div>
  );
}
