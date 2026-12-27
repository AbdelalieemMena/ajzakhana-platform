import AlertBell from "@/components/AlertBell";
import DashboardLayout from "@/components/DashboardLayout";
import { ProfileOnboardingTour, hasSeenProfileTour } from "@/components/ProfileOnboardingTour";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { ALERT_POLL_INTERVAL_MS } from "@shared/alerts";
import { formatPersonalIdentityLine } from "@shared/personalProfile";
import { resolveUserExperience } from "@shared/userExperience";
import { Award, BookOpenCheck, CalendarDays, CheckCircle2, Clock3, Copy, Flame, LockKeyhole, Share2, Sparkles, Target, Users } from "lucide-react";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

const visibilityLabels = { private: "خاص", link: "بالرابط فقط", public: "عام" } as const;

type Visibility = keyof typeof visibilityLabels;

export default function Profile() {
  const profile = trpc.product.profile.summary.useQuery();
  const personalProfile = trpc.profile.getAcademic.useQuery();
  const user = trpc.auth.me.useQuery();
  const shares = trpc.product.profile.shares.useQuery();
  const [, setLocation] = useLocation();
  const alerts = trpc.business.alerts.mine.useQuery(undefined, {
    refetchInterval: ALERT_POLL_INTERVAL_MS,
    refetchOnWindowFocus: true,
  });
  const utils = trpc.useUtils();
  const updateShare = trpc.product.profile.updateShare.useMutation({
    onSuccess: () => { toast.success("تم تحديث خصوصية الشارة"); utils.product.profile.shares.invalidate(); },
    onError: (error) => toast.error(error.message),
  });
  const [copying, setCopying] = useState<string | null>(null);
  const [tourOpen, setTourOpen] = useState(false);

  useEffect(() => {
    if (user.data?.id && !hasSeenProfileTour(user.data.id)) {
      const timer = window.setTimeout(() => setTourOpen(true), 250);
      return () => window.clearTimeout(timer);
    }
  }, [user.data?.id]);

  const data = profile.data;
  const experience = resolveUserExperience(
    personalProfile.data as { userCategory?: string | null; studentLevel?: string | null } | null | undefined
  );
  const identityLine = formatPersonalIdentityLine(personalProfile.data);
  const personalBio = (personalProfile.data as { bio?: string | null } | null | undefined)?.bio?.trim() || null;
  const referralsCount = (data?.totals as { referralsCount?: number } | undefined)?.referralsCount ?? 0;
  const firstPublicShareToken = (shares.data ?? []).find((s) => s.shareToken && s.visibility !== "private")?.shareToken;
  const stats = [
    { icon: Clock3, label: experience === "graduate" ? "دقائق التطوير" : "دقائق التركيز", value: data?.totals.focusMinutes ?? 0 },
    { icon: BookOpenCheck, label: "جلسات شخصية", value: data?.totals.personalSessions ?? 0 },
    { icon: Flame, label: experience === "graduate" ? "جلسات الإنجاز" : "جلسات الغرف", value: data?.totals.roomSessions ?? 0 },
    { icon: CheckCircle2, label: "مهام مكتملة", value: data?.totals.completedTasks ?? 0 },
    { icon: CalendarDays, label: "أيام نشطة", value: data?.totals.activeDays ?? 0 },
    { icon: Target, label: "أيام العبادة", value: data?.totals.worshipDays ?? 0 },
  ];
  const shareByAchievement = new Map((shares.data ?? []).map((share) => [share.achievementId, share]));
  const copyShare = async (achievementId: string, token: string) => {
    setCopying(achievementId);
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/share/achievement/${token}`);
      toast.success("تم نسخ رابط الشارة");
    } catch {
      toast.error("تعذر نسخ الرابط تلقائيًا");
    } finally {
      setCopying(null);
    }
  };

  return (
    <DashboardLayout>
      <ProfileOnboardingTour
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        userId={user.data?.id}
        userName={user.data?.name}
        experience={experience}
        onEditIdentity={() => setLocation("/settings")}
      />
      <main dir="rtl" className="min-h-screen bg-[#fff3e5] px-4 py-8 dark:bg-[#371931] md:px-8">
        <div className="mx-auto max-w-6xl space-y-8">
          <header className="rounded-3xl bg-[#371931] p-6 text-[#ead9dd] md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-[#9b7b3d]">مساحتي الشخصية</p>
                <h1 className="mt-2 font-display text-4xl font-bold">{user.data?.name || "ملفي الشخصي"}</h1>
                {identityLine ? <p className="mt-2 text-sm font-bold text-[#d4af5a]">{identityLine}</p> : null}
                <p className="mt-2 text-sm leading-7 text-[#ead9dd]">
                  {personalBio || "هنا ترى أثر محاولاتك الصغيرة، جلسة بعد جلسة."}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setLocation("/settings")}
                    className="text-xs font-bold text-[#d4af5a] underline underline-offset-4"
                  >
                    تعديل هويتي ومعلوماتي
                  </button>
                  <button
                    type="button"
                    onClick={() => setTourOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af5a]/35 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-[#fff3e5] transition hover:bg-white/15"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#d4af5a]" />
                    جولة في مساحتك
                  </button>
                </div>
              </div>
              {user.data?.id ? (
                <AlertBell
                  scope="student"
                  viewerId={user.data.id}
                  items={alerts.data ?? []}
                  label="تحديثات على اشتراكك"
                  emptyLabel="لا تحديثات جديدة"
                  onOpen={() => { void alerts.refetch(); setLocation("/pricing"); }}
                />
              ) : null}
            </div>
          </header>

          {profile.isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((item) => <Skeleton key={item} className="h-28 rounded-2xl" />)}
            </div>
          ) : profile.isError ? (
            <p role="alert" className="rounded-2xl bg-red-50 p-4 text-red-800">تعذر تحميل إحصائيات الملف الشخصي.</p>
          ) : (
            <>
              <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {stats.map(({ icon: Icon, label, value }) => (
                  <Card key={label} className="border-0 bg-white/85 shadow-sm">
                    <CardContent className="flex items-center gap-4 p-5">
                      <div className="rounded-2xl bg-[#ead9dd] p-3 text-[#705466]"><Icon className="h-5 w-5" /></div>
                      <div>
                        <p className="text-sm text-[#705466]">{label}</p>
                        <p className="mt-1 text-2xl font-bold text-[#371931]">{value}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </section>
              <section className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-[#d4af5a]/35 bg-white/85 p-5 shadow-sm sm:flex-row sm:items-center dark:bg-[#2a1525]">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#371931] text-[#d4af5a]">
                    <Users className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#9b7b3d]">دالّ على الخير</p>
                    <p className="mt-0.5 text-sm font-bold text-[#371931] dark:text-[#fff3e5]">
                      انضم عن طريقك {referralsCount} {referralsCount === 1 ? "طالب" : "طلاب / رفاق"}
                    </p>
                    <p className="text-xs text-[#705466] dark:text-[#ead9dd]">
                      شارك أي شارة مفتوحة لفتح شارة «دالّ على الخير» لما صاحبك يسجّل من الرابط.
                    </p>
                  </div>
                </div>
                {firstPublicShareToken ? (
                  <Button
                    size="sm"
                    onClick={() => copyShare("referral", firstPublicShareToken)}
                    className="gap-1.5 rounded-full bg-[#371931] text-[#fff3e5] hover:bg-[#5b334f]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    انسخ رابط دعوتك
                  </Button>
                ) : null}
              </section>
              <section className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
                <Card className="border-0 bg-white/85 shadow-sm">
                  <CardHeader>
                    <CardTitle className="font-display text-[#371931]">
                      {experience === "graduate" ? "سجل جلسات التطوير" : "سجل جلسات المذاكرة"}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {data?.recentSessions.length ? data.recentSessions.map((session) => (
                      <div key={session.id} className="flex items-center justify-between gap-4 rounded-2xl bg-[#ead9dd] p-4">
                        <div>
                          <p className="font-medium text-[#371931]">{session.goal}</p>
                          <p className="mt-1 text-xs text-[#705466]">{session.source} · {new Date(session.completedAt).toLocaleDateString("ar-EG")}</p>
                        </div>
                        <span className="whitespace-nowrap text-sm font-semibold text-[#371931]">{session.durationMinutes} دقيقة</span>
                      </div>
                    )) : (
                      <p className="py-8 text-center text-[#705466]">ستظهر جلساتك هنا بعد أول إنجاز.</p>
                    )}
                  </CardContent>
                </Card>
                <Card className="border-0 bg-white/85 shadow-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 font-display text-[#371931]">
                      <Award className="h-5 w-5 text-[#9b7b3d]" />
                      الإنجازات
                    </CardTitle>
                    <p className="text-xs leading-6 text-[#705466]">تحكم فيمن يستطيع رؤية كل شارة، ولا تُشارك الشارات إلا بعد فتحها.</p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {data?.achievements.map((achievement) => {
                      const share = shareByAchievement.get(achievement.id);
                      const visibility = (share?.visibility ?? "private") as Visibility;
                      return (
                        <div key={achievement.id} className={`rounded-2xl border p-4 ${achievement.unlocked ? "border-[#9b7b3d] bg-[#ead9dd]" : "border-[#fff3e5] bg-[#ead9dd] opacity-55"}`}>
                          <div className="flex items-center justify-between gap-3">
                            <p className="font-medium text-[#371931]">{achievement.title}</p>
                            {achievement.unlocked ? <CheckCircle2 className="h-4 w-4 text-[#9b7b3d]" /> : <LockKeyhole className="h-4 w-4 text-[#705466]" />}
                          </div>
                          <p className="mt-1 text-xs leading-6 text-[#705466]">{achievement.description}</p>
                          {achievement.unlocked && (
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <select
                                aria-label={`خصوصية ${achievement.title}`}
                                value={visibility}
                                disabled={updateShare.isPending}
                                onChange={(event) => updateShare.mutate({ achievementId: achievement.id, visibility: event.target.value as Visibility })}
                                className="h-9 rounded-lg border border-[#fff3e5] bg-white px-2 text-xs text-[#371931]"
                              >
                                {Object.entries(visibilityLabels).map(([value, label]) => (
                                  <option key={value} value={value}>{label}</option>
                                ))}
                              </select>
                              {share?.shareToken && visibility !== "private" && (
                                <Button size="sm" variant="outline" disabled={copying === achievement.id} onClick={() => copyShare(achievement.id, share.shareToken!)} className="gap-1 border-[#fff3e5] text-xs text-[#371931]">
                                  <Copy className="h-3.5 w-3.5" />
                                  {copying === achievement.id ? "جارٍ النسخ…" : "نسخ الرابط"}
                                </Button>
                              )}
                              <span className="flex items-center gap-1 text-[11px] text-[#705466]">
                                <Share2 className="h-3.5 w-3.5" />
                                {visibilityLabels[visibility]}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </section>
            </>
          )}
        </div>
      </main>
    </DashboardLayout>
  );
}
