import React, { useState } from "react";
import { BookOpen, FileText, LogIn, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { useCmsPage } from "@/hooks/useCmsPage";
import { useSupportContact } from "@/hooks/useSupportContact";
import { copyInviteCode, roomTypeLabels, type RoomSummary, type SuggestedRoom } from "./rooms/roomTypes";
import { RoomLabelChips } from "./rooms/RoomLabels";
import { CohortRhythmStat, RoomScheduleBanner } from "./rooms/RoomCohort";
import { parseRoomLabelInput, ROOM_LABEL_SUGGESTIONS } from "@shared/roomLabels";
import { ALERT_POLL_INTERVAL_MS } from "@shared/alerts";

function RoomSummaryCard({ room }: { room: RoomSummary }) {
  const [, setLocation] = useLocation();
  return (
    <Card className="room-accent border border-[#371931]/10 bg-white/85 shadow-sm dark:border-white/10 dark:bg-[#371931]" dir="rtl">
      <CardContent className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#ead9dd] px-2.5 py-1 text-[11px] font-bold text-[#9b7b3d]">{roomTypeLabels[room.roomType]}</span>
              <span className="rounded-full bg-[#ead9dd] px-2.5 py-1 text-[11px] text-[#371931]">{room.myRole === "owner" ? "مالك" : room.myRole === "leader" ? "قائد" : "عضو"}</span>
            </div>
            <h3 className="truncate font-display text-xl font-bold text-[#371931] dark:text-[#fff3e5]">{room.title}</h3>
            <p className="mt-1 flex items-center gap-2 text-sm text-[#705466]"><BookOpen className="h-4 w-4" />{room.subjectTitle}</p>
            <div className="mt-2"><RoomLabelChips labels={room.labels} /></div>
          </div>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#371931] text-[#9b7b3d]"><Users className="h-5 w-5" /></span>
        </div>
        <p className="text-sm leading-7 text-[#705466]">{room.goal}</p>
        <div className="rounded-2xl bg-[#ead9dd] p-3 dark:bg-white/10">
          <div className="flex items-center justify-between text-xs font-bold text-[#705466]">
            <span>تقدم أهداف الفريق</span>
            <span>{room.completedGoalCount}/{room.goalCount} · {room.completionPercent}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/70">
            <div className="h-full rounded-full bg-ajzakhana-teal dark:bg-ajzakhana-teal-dark" style={{ width: `${room.completionPercent}%` }} />
          </div>
        </div>
        {/* FR-ROM-15 and FR-ROM-17 on the card, where a student decides which
            room to open. */}
        <RoomScheduleBanner roomId={room.id} />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#705466]">
          <span className="flex items-center gap-1"><Users className="h-4 w-4" />{room.memberCount} أعضاء</span>
          <CohortRhythmStat roomId={room.id} />
          <button type="button" onClick={() => copyInviteCode(room.inviteCode, toast)} className="rounded-full bg-white px-3 py-1 font-bold text-[#371931]" dir="ltr">{room.inviteCode} · نسخ</button>
        </div>
        <Button onClick={() => setLocation(`/rooms/${room.id}`)} className="w-full bg-[#371931] hover:bg-[#5b334f]">ادخل الغرفة</Button>
      </CardContent>
    </Card>
  );
}

function SuggestedRoomCard({ room }: { room: SuggestedRoom }) {
  return (
    <Card className="room-accent border border-dashed border-[#9b7b3d]/40 bg-white/70 shadow-none dark:border-white/15 dark:bg-white/5" dir="rtl">
      <CardContent className="space-y-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#ead9dd] px-2.5 py-1 text-[11px] font-bold text-[#9b7b3d]">{roomTypeLabels[room.roomType]}</span>
          <span className="rounded-full bg-[#ead9dd] px-2.5 py-1 text-[11px] text-[#371931]">{room.academicYear}</span>
        </div>
        <h3 className="truncate font-display text-lg font-bold text-[#371931] dark:text-[#fff3e5]">{room.title}</h3>
        {room.subjectTitle ? <p className="flex items-center gap-2 text-sm text-[#705466]"><BookOpen className="h-4 w-4" />{room.subjectTitle}</p> : null}
        <RoomLabelChips labels={room.labels} />
        <div className="flex items-center justify-between text-xs text-[#705466]">
          <span className="flex items-center gap-1"><Users className="h-4 w-4" />{room.memberCount} أعضاء</span>
          <span>{room.leaderName ? `بقيادة ${room.leaderName}` : "من دفعتك"}</span>
        </div>
        {/* Seeing a room is not entering it: there is no join button here, and
            the payload carries no invite code. */}
        <p className="rounded-xl bg-[#ead9dd]/70 px-3 py-2 text-[11px] leading-5 text-[#5b334f]">
          للدخول اطلب كود الدعوة من قائد الغرفة. الظهور هنا لا يفتح الباب.
        </p>
      </CardContent>
    </Card>
  );
}

function SuggestedRooms({
  data,
  isLoading,
}: {
  data: { rooms: SuggestedRoom[]; scopeLabel: string | null; reason: string | null } | undefined;
  isLoading: boolean;
}) {
  if (isLoading) return null;
  if (data?.reason === "no_profile") {
    return (
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-bold text-[#371931] dark:text-[#fff3e5]">مقترحة لك</h2>
        <Card className="border-dashed bg-transparent dark:border-white/15">
          <CardContent className="py-8 text-center text-sm text-[#705466]">
            أكمل كليتك وقسمك في الإعدادات لنعرض لك غرف دفعتك.
          </CardContent>
        </Card>
      </section>
    );
  }
  if (!data?.rooms.length) return null;
  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#371931] dark:text-[#fff3e5]">مقترحة لك</h2>
        <p className="mt-1 text-sm text-[#705466] dark:text-[#fff3e5]">غرف من {data.scopeLabel}. تُعرض لتعرف أنها موجودة، والدخول يبقى بكود الدعوة.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {data.rooms.map((room) => <SuggestedRoomCard key={room.id} room={room} />)}
      </div>
    </section>
  );
}

export default function Rooms() {
  const cms = useCmsPage("rooms");
  const utils = trpc.useUtils();
  const [, setLocation] = useLocation();
  // FR-ROM-04: goals and member counts belong to the whole room, so the list
  // refreshes on the shared cadence instead of waiting for a reload.
  const rooms = trpc.product.rooms.list.useQuery(undefined, {
    refetchInterval: ALERT_POLL_INTERVAL_MS,
    refetchOnWindowFocus: true,
  });
  const suggested = trpc.product.rooms.suggested.useQuery();
  const subjects = trpc.product.study.list.useQuery();
  const access = trpc.business.access.rooms.useQuery();
  const contact = useSupportContact();
  const roomsReady = !access.isLoading;
  const canUseRooms = access.data?.allowed === true;
  // FR-ROM-07: the refusal copy and its destination come from the server, so a
  // broken entitlement check never reads as «you did not pay», and a plans page
  // with nothing to serve never becomes a dead link.
  const refusal = roomsReady && !canUseRooms
    ? access.isError
      ? { message: "تعذّر التحقق من وصولك للغرف الآن. العطل مؤقت عندنا، لا في دفعك ولا في حسابك. أعد المحاولة بعد قليل.", actionHref: contact.whatsappUrl, actionLabel: "راسلنا", temporary: true }
      : {
          message: access.data?.message ?? "",
          actionHref: access.data?.actionHref ?? "/pricing",
          actionLabel: access.data?.actionLabel ?? "عرض الباقات",
          temporary: access.data?.reason === "check_failed",
        }
    : null;
  const blockedLabel = refusal?.temporary ? "تعذّر التحقق. أعد المحاولة" : "يحتاج اشتراك غرف";
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [roomType, setRoomType] = useState<"course" | "capstone">("course");
  const [inviteCode, setInviteCode] = useState("");
  const [labelsText, setLabelsText] = useState("");
  const createRoom = trpc.product.rooms.create.useMutation({
    onSuccess: (data) => {
      setTitle("");
      setGoal("");
      setSubjectId("");
      setLabelsText("");
      toast.success(`تم إنشاء الغرفة. كود الدعوة: ${data.inviteCode}`);
      void utils.product.rooms.list.invalidate();
      setLocation(`/rooms/${data.id}`);
    },
    onError: (error) => toast.error(error.message),
  });
  const joinRoom = trpc.product.rooms.join.useMutation({
    onSuccess: (data) => {
      setInviteCode("");
      toast.success("انضممت إلى الغرفة بنجاح");
      void utils.product.rooms.list.invalidate();
      setLocation(`/rooms/${data.roomId}`);
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <DashboardLayout>
      <main dir="rtl" className="min-h-screen bg-[#fff3e5] px-4 py-8 dark:bg-[#371931] md:px-8">
        <div className="mx-auto max-w-6xl space-y-8">
          <header className="relative overflow-hidden rounded-[2.4rem] border border-[#9b7b3d]/20 bg-[#ead9dd] p-7 dark:border-white/10 dark:bg-[#371931] sm:p-9">
            <div className="relative">
              <p className="text-sm font-medium text-[#705466] dark:text-[#9b7b3d]">{cms.t("kicker", "حيث لا تكتمل المسألة وحدك")}</p>
              <h1 className="mt-2 font-display text-4xl font-bold text-[#371931] dark:text-[#fff3e5]">{cms.t("title", "غرف المذاكرة للمقررات والمشاريع.")}</h1>
              <p className="mt-3 max-w-2xl leading-8 text-[#705466] dark:text-[#fff3e5]">{cms.t("text", "هدف واحد، مؤقت يمشي للجميع، وبورد يبقى بعد الجلسة. إلى 1 نوفمبر الغرف مفتوحة. بعدها الرفقة باشتراك أو منحة أجزخانة.")}</p>
              {refusal ? (
                <div role="note" className="mt-4 rounded-2xl border border-[#9b7b3d]/40 bg-[#fff3e5] px-4 py-3 text-sm leading-7 text-[#5b334f]">
                  <p>{refusal.message}</p>
                  <a href={refusal.actionHref} className="mt-3 inline-flex rounded-full bg-[#371931] px-5 py-2.5 text-sm font-bold text-[#fff3e5]">{refusal.actionLabel}</a>
                </div>
              ) : null}
            </div>
          </header>
          <section className="grid gap-6 lg:grid-cols-2">
            <Card className="border border-[#371931]/10 bg-white/85 shadow-sm dark:border-white/10 dark:bg-[#371931]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[#371931] dark:text-[#fff3e5]"><Plus className="h-5 w-5" />إنشاء مساحة الفريق</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input aria-label="اسم الغرفة" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="اسم الغرفة: فريق مشروع التخرج" disabled={!canUseRooms} />
                <Input aria-label="هدف الغرفة" value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="الهدف الأول: إنهاء مخطط قاعدة البيانات" disabled={!canUseRooms} />
                <div className="grid gap-2 sm:grid-cols-2">
                  <select aria-label="نوع الغرفة" value={roomType} onChange={(event) => setRoomType(event.target.value as typeof roomType)} className="h-10 rounded-md border border-input bg-background px-3 text-sm" disabled={!canUseRooms}>
                    <option value="course">غرفة مقرر</option>
                    <option value="capstone">غرفة مشروع تخرج</option>
                  </select>
                  <select aria-label="المادة" value={subjectId} onChange={(event) => setSubjectId(event.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm" disabled={!canUseRooms}>
                    <option value="">اختر المادة المرتبطة</option>
                    {subjects.data?.map((subject) => <option key={subject.id} value={subject.id}>{subject.title}</option>)}
                  </select>
                </div>
                <Input aria-label="تخصصات الغرفة" value={labelsText} onChange={(event) => setLabelsText(event.target.value)} placeholder="تخصصات الغرفة، افصل بفاصلة: هندسة، امتحان نهائي" disabled={!canUseRooms} />
                <div className="flex flex-wrap gap-1.5">
                  {ROOM_LABEL_SUGGESTIONS.slice(0, 6).map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      disabled={!canUseRooms}
                      onClick={() => setLabelsText((current) => (current.trim() ? `${current}، ${suggestion}` : suggestion))}
                      className="rounded-full bg-[#ead9dd] px-2.5 py-1 text-[11px] font-bold text-[#5b334f] disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
                <Button disabled={!canUseRooms || createRoom.isPending || !title || !goal || !subjectId} onClick={() => createRoom.mutate({ title, goal, roomType, subjectId: Number(subjectId), labels: parseRoomLabelInput(labelsText) })} className="w-full bg-[#371931] hover:bg-[#5b334f]">
                  {!roomsReady ? "جارٍ التحقق…" : !canUseRooms ? blockedLabel : createRoom.isPending ? "جارٍ الإنشاء…" : "إنشاء المساحة"}
                </Button>
              </CardContent>
            </Card>
            <Card className="border-0 bg-[#371931] text-[#ead9dd] shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><LogIn className="h-5 w-5" />الانضمام بكود دعوة</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm leading-7 text-[#ead9dd]">أدخل كود زميلك للانضمام إلى مساحة المادة أو مشروع التخرج والمؤقت المشترك.</p>
                <Input aria-label="كود الدعوة" value={inviteCode} onChange={(event) => setInviteCode(event.target.value.toUpperCase())} placeholder="AJZ-XXXXXXX" className="border-white/20 bg-white/10 text-white placeholder:text-white/50" disabled={!canUseRooms} />
                <Button disabled={!canUseRooms || joinRoom.isPending || !inviteCode} onClick={() => joinRoom.mutate({ inviteCode })} className="w-full bg-[#9b7b3d] text-[#371931] hover:bg-[#ead9dd]">
                  {!roomsReady ? "جارٍ التحقق…" : !canUseRooms ? blockedLabel : joinRoom.isPending ? "جارٍ الانضمام…" : "انضمام"}
                </Button>
              </CardContent>
            </Card>
          </section>
          <section className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#371931] dark:text-[#fff3e5]">مساحاتك</h2>
                <p className="mt-1 text-sm text-[#705466] dark:text-[#fff3e5]">ادخل الغرفة للمؤقت والأهداف وبورد الدفعة.</p>
              </div>
              <FileText className="h-6 w-6 text-[#9b7b3d]" />
            </div>
            {rooms.isLoading && <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-64 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" /></div>}
            {rooms.isError && <p role="alert" className="text-red-700">تعذر تحميل الغرف. حاول مرة أخرى.</p>}
            {!rooms.isLoading && !rooms.isError && rooms.data?.length === 0 && (
              <Card className="border-dashed bg-transparent dark:border-white/15">
                <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                  <Users className="h-10 w-10 text-[#705466]" />
                  <p className="text-[#705466]">لا توجد مساحات بعد. أنشئ غرفة لمقرر، ثم ادعُ ثلاثة من دفعتك بالكود.</p>
                </CardContent>
              </Card>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              {rooms.data?.map((room) => <RoomSummaryCard key={room.id} room={room} />)}
            </div>
          </section>
          <SuggestedRooms data={suggested.data} isLoading={suggested.isLoading} />
        </div>
      </main>
    </DashboardLayout>
  );
}
