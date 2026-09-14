import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";

export function AchievementSharePrompt() {
  const { user } = useAuth();
  const profile = trpc.product.profile.summary.useQuery(undefined, { enabled: Boolean(user) });
  const shares = trpc.product.profile.shares.useQuery(undefined, { enabled: Boolean(user) });
  const utils = trpc.useUtils();
  const updateShare = trpc.product.profile.updateShare.useMutation({
    onSuccess: async (result) => {
      toast.success("رابط الشارة جاهز للمشاركة");
      await utils.product.profile.shares.invalidate();
      if (result.shareToken) {
        try {
          await navigator.clipboard.writeText(`${window.location.origin}/share/achievement/${result.shareToken}`);
        } catch {
          /* clipboard may be blocked */
        }
      }
    },
    onError: (error) => toast.error(error.message),
  });
  const [hidden, setHidden] = useState(false);
  const first = profile.data?.achievements.find((item) => item.id === "first-session" && item.unlocked);
  const share = shares.data?.find((item) => item.achievementId === "first-session");
  const alreadyPublic = Boolean(share?.shareToken && share.visibility !== "private");

  if (!user || !first || hidden || alreadyPublic) return null;

  return (
    <div className="mb-4 rounded-2xl border border-[#9b7b3d]/35 bg-white/80 p-4 text-right text-[#371931] dark:bg-white/5 dark:text-[#fff3e5]">
      <p className="text-xs font-bold text-[#9b7b3d]">لحظة الإنجاز</p>
      <h2 className="mt-1 font-display text-2xl">{first.title}</h2>
      <p className="mt-1 text-sm leading-7 text-[#705466] dark:text-[#ead9dd]">{first.description} يمكنك مشاركة الشارة باسمك الظاهر فقط، بلا ورد ولا صلاة.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          size="sm"
          className="bg-[#371931] text-[#fff3e5]"
          disabled={updateShare.isPending}
          onClick={() => updateShare.mutate({ achievementId: "first-session", visibility: "link" })}
        >
          مشاركة الرابط
        </Button>
        <button type="button" className="text-xs font-bold text-[#705466]" onClick={() => setHidden(true)}>
          لاحقًا
        </button>
      </div>
    </div>
  );
}
