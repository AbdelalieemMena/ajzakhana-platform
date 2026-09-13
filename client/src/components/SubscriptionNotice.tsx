import { ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

export default function SubscriptionNotice() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const rooms = trpc.business.access.rooms.useQuery(undefined, { enabled: isAuthenticated });
  if (!isAuthenticated || !rooms.data?.grace) return null;

  return (
    <div className="border-b border-[#9b7b3d]/30 bg-[#371931] px-4 py-3 text-[#fff3e5]" dir="rtl">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-7">
          غرف المذاكرة هتفضل مفتوحة لك مجانًا حتى <strong>1 نوفمبر 2026</strong>.
          بعد كده الرفقة باشتراك فردي (40 ج) أو دائرة حتى خمسة (180 ج)، أو بمنحة أجزخانة.
          باقي يومك يبقى مجاني.
        </p>
        <button
          type="button"
          onClick={() => setLocation("/pricing")}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#9b7b3d] px-4 py-2 text-sm font-bold text-[#371931]"
        >
          انظر الباقات <ArrowLeft className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
