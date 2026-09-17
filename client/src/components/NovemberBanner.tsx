import { useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  NOVEMBER_BANNER_BODY,
  NOVEMBER_BANNER_CTA,
  NOVEMBER_BANNER_DISMISS,
  NOVEMBER_BANNER_HEADING,
  shouldShowNovemberBanner,
} from "@shared/saasPlans";

const storageKey = (userId: number) => `ajzakhana-november-banner:${userId}`;

function readDismissedAt(userId: number) {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(storageKey(userId));
  } catch {
    return null;
  }
}

export function NovemberBanner({ now }: { now?: Date }) {
  const { user } = useAuth();
  const [, setTick] = useState(0);

  if (!user?.id) return null;
  const dismissedAt = readDismissedAt(user.id);
  if (!shouldShowNovemberBanner(now ?? new Date(), dismissedAt)) return null;

  return (
    <div
      className="sticky top-0 z-50 border-b border-[#9b7b3d]/40 bg-[#371931] px-4 py-3 text-[#fff3e5]"
      dir="rtl"
      role="status"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="font-display text-base font-bold">{NOVEMBER_BANNER_HEADING}</p>
          <p className="text-sm leading-7">{NOVEMBER_BANNER_BODY}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Link
            href="/pricing"
            className="rounded-full bg-[#9b7b3d] px-4 py-2 text-sm font-bold text-[#371931]"
          >
            {NOVEMBER_BANNER_CTA}
          </Link>
          <button
            type="button"
            className="text-sm font-bold text-[#ead9dd]"
            onClick={() => {
              try {
                window.localStorage.setItem(storageKey(user.id), new Date().toISOString());
              } catch {
                /* private mode / quota */
              }
              setTick((tick) => tick + 1);
            }}
          >
            {NOVEMBER_BANNER_DISMISS}
          </button>
        </div>
      </div>
    </div>
  );
}

export default NovemberBanner;
