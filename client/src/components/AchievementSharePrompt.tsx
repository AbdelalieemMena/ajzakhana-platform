import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { pickSharePromptAchievement } from "@shared/achievements";

const DISMISSED_KEY = "ajzakhana-dismissed-share-prompts";

function readDismissed(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(DISMISSED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === "string"));
  } catch {
    return new Set();
  }
}

function writeDismissed(ids: Set<string>) {
  try {
    window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    /* local storage may be unavailable */
  }
}

export function AchievementSharePrompt() {
  const { user } = useAuth();
  const profile = trpc.product.profile.summary.useQuery(undefined, { enabled: Boolean(user) });
  const shares = trpc.product.profile.shares.useQuery(undefined, { enabled: Boolean(user) });
  const utils = trpc.useUtils();
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => readDismissed());
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const updateShare = trpc.product.profile.updateShare.useMutation({
    onSuccess: async (result) => {
      await utils.product.profile.shares.invalidate();
      if (result.shareToken) {
        const shareUrl = `${window.location.origin}/share/achievement/${result.shareToken}`;
        try {
          await navigator.clipboard.writeText(shareUrl);
          toast.success("نُسخ رابط الشارة. شاركه مع دفعتك!");
          setCopiedUrl(null);
        } catch {
          setCopiedUrl(shareUrl);
          toast.success("رابط الشارة جاهز للمشاركة");
        }
      } else {
        toast.success("رابط الشارة جاهز للمشاركة");
      }
    },
    onError: (error) => toast.error(error.message),
  });

  const achievement = pickSharePromptAchievement(
    profile.data?.achievements,
    shares.data,
    dismissedIds
  );

  if (!user || !achievement) return null;

  const dismiss = () => {
    const next = new Set(dismissedIds);
    next.add(achievement.id);
    setDismissedIds(next);
    setCopiedUrl(null);
    writeDismissed(next);
  };

  return (
    <div className="mb-4 rounded-2xl border border-[#9b7b3d]/35 bg-white/80 p-4 text-right text-[#371931] dark:bg-white/5 dark:text-[#fff3e5]">
      <p className="text-xs font-bold text-[#9b7b3d]">لحظة الإنجاز</p>
      <h2 className="mt-1 font-display text-2xl">{achievement.title}</h2>
      <p className="mt-1 text-sm leading-7 text-[#705466] dark:text-[#ead9dd]">
        {achievement.description} يمكنك مشاركة الشارة باسمك الظاهر فقط، بلا ورد ولا صلاة.
      </p>
      {copiedUrl ? (
        <p className="mt-2 break-all rounded-xl bg-[#ead9dd]/70 px-3 py-2 text-xs text-[#371931] dark:bg-white/10 dark:text-[#fff3e5]" dir="ltr">
          {copiedUrl}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          className="bg-[#371931] text-[#fff3e5]"
          disabled={updateShare.isPending}
          onClick={() => updateShare.mutate({ achievementId: achievement.id, visibility: "link" })}
        >
          {updateShare.isPending ? "جارٍ التجهيز…" : "مشاركة الرابط"}
        </Button>
        <button type="button" className="text-xs font-bold text-[#705466]" onClick={dismiss}>
          لاحقًا
        </button>
      </div>
    </div>
  );
}
