import { Card, CardContent } from "@/components/ui/card";
import React, { useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Award, CheckCircle2, Home, LockKeyhole } from "lucide-react";
import { Link, useRoute } from "wouter";
import { REFERRAL_COOKIE, sanitizeShareToken } from "@shared/referrals";

export default function AchievementShare() {
  const [, params] = useRoute("/share/achievement/:shareToken");
  const shared = trpc.product.profile.shared.useQuery(
    { shareToken: params?.shareToken ?? "" },
    { enabled: Boolean(params?.shareToken) },
  );
  const data = shared.data;

  useEffect(() => {
    const token = sanitizeShareToken(params?.shareToken ?? "");
    if (!token || !data) return;
    document.cookie = `${REFERRAL_COOKIE}=${token}; path=/; max-age=${14 * 24 * 60 * 60}; samesite=lax`;
  }, [params?.shareToken, data]);

  return <main dir="rtl" className="relative flex min-h-screen items-center justify-center bg-[#fff3e5] px-4 py-10 text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5]"><Link href="/" className="absolute right-4 top-4 inline-flex items-center gap-2 rounded-full border border-[#371931]/10 bg-white/80 px-4 py-2 text-sm font-bold text-[#371931] shadow-sm transition hover:-translate-y-0.5 hover:bg-white"><Home className="h-4 w-4" />الرئيسية</Link>
    <Card className="w-full max-w-lg border-0 bg-white/90 shadow-xl">
      <CardContent className="space-y-5 p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#ead9dd] text-[#9b7b3d]"><Award className="h-8 w-8" /></div>
        {shared.isLoading ? <p className="text-[#705466]">جارٍ تحميل الإنجاز…</p> : data ? <>
          <p className="text-sm font-medium text-[#705466]">إنجاز من أجزخانة</p>
          <h1 className="font-display text-3xl font-bold text-[#371931]">{data.title}</h1>
          <p className="leading-8 text-[#705466]">{data.description}</p>
          <p className="leading-8 text-[#705466]">أحرز هذا الإنجاز الطالب {data.userName ?? "طالب من أجزخانة"}.</p>
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-[#ead9dd] p-4 text-sm text-[#371931]"><CheckCircle2 className="h-5 w-5 text-[#9b7b3d]" />تمت مشاركة هذا الإنجاز بإذن صاحبه.</div>
        </> : <>
          <LockKeyhole className="mx-auto h-8 w-8 text-[#705466]" />
          <h1 className="font-display text-2xl font-bold text-[#371931]">هذا الرابط غير متاح</h1>
          <p className="leading-8 text-[#705466]">قد يكون الإنجاز خاصًا أو انتهت صلاحية رابط المشاركة.</p>
        </>}
      </CardContent>
    </Card>
  </main>;
}
