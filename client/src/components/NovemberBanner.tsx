import { useEffect, useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { shouldShowNovemberBanner } from "@shared/saasPlans";

const storageKey = (userId: number) => `ajzakhana-november-banner:${userId}`;

export function NovemberBanner() {
  const { user } = useAuth();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!user?.id) {
      setVisible(false);
      return;
    }
    let dismissedAt: string | null = null;
    try {
      dismissedAt = window.localStorage.getItem(storageKey(user.id));
    } catch {
      dismissedAt = null;
    }
    setVisible(shouldShowNovemberBanner(new Date(), dismissedAt));
  }, [user?.id]);

  if (!visible || !user?.id) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#9b7b3d]/40 bg-[#ead9dd] px-4 py-3 text-sm text-[#371931]" role="status">
      <p>
        من 1 نوفمبر تحتاج غرف المذاكرة اشتراكًا أو منحة أجزخانة. يومك وموادك وعبادتك تبقى مجانية.
      </p>
      <div className="flex items-center gap-2">
        <Link href="/pricing" className="rounded-full bg-[#371931] px-3 py-1.5 text-xs font-bold text-[#fff3e5]">
          خطط الغرف
        </Link>
        <button
          type="button"
          className="text-xs font-bold text-[#705466]"
          onClick={() => {
            try {
              window.localStorage.setItem(storageKey(user.id), new Date().toISOString());
            } catch {
              /* ignore */
            }
            setVisible(false);
          }}
        >
          إخفاء لأسبوع
        </button>
      </div>
    </div>
  );
}
