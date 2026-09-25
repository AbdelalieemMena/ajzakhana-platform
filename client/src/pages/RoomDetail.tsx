import React from "react";
import { ArrowRight, BookOpen, Users } from "lucide-react";
import { useLocation, useRoute } from "wouter";
import DashboardLayout from "@/components/DashboardLayout";
import { RoomBoard } from "./rooms/RoomBoard";
import { RoomWorkspace } from "./rooms/RoomWorkspace";
import { roomTypeLabels, type RoomSummary } from "./rooms/roomTypes";
import { RoomLabelChips } from "./rooms/RoomLabels";
import { CohortRhythmStat, RoomScheduleBanner } from "./rooms/RoomCohort";
import { ALERT_POLL_INTERVAL_MS } from "@shared/alerts";
import { trpc } from "@/lib/trpc";

export default function RoomDetail() {
  const [, params] = useRoute("/rooms/:roomId");
  const [, setLocation] = useLocation();
  const roomId = Number(params?.roomId);
  const valid = Number.isInteger(roomId) && roomId > 0;
  // The room's goals, labels and member list belong to everyone in it, so this
  // refreshes on the shared cadence rather than only when the page is opened.
  const room = trpc.product.rooms.get.useQuery(
    { roomId },
    { enabled: valid, refetchInterval: ALERT_POLL_INTERVAL_MS, refetchOnWindowFocus: true }
  );

  return (
    <DashboardLayout>
      <main dir="rtl" className="min-h-screen bg-[#fff3e5] px-4 py-8 dark:bg-[#371931] md:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <button type="button" onClick={() => setLocation("/rooms")} className="inline-flex items-center gap-2 text-sm font-bold text-[#705466]">
            <ArrowRight className="h-4 w-4" /> مساحاتك
          </button>
          {!valid || room.isError ? (
            <p role="alert" className="text-[#A33B45]">هذه الغرفة غير متاحة لحسابك.</p>
          ) : room.isLoading || !room.data ? (
            <p className="text-[#705466]">جارٍ فتح الغرفة…</p>
          ) : (
            <RoomDetailBody room={room.data as RoomSummary} />
          )}
        </div>
      </main>
    </DashboardLayout>
  );
}

function RoomDetailBody({ room }: { room: RoomSummary }) {
  return (
    <>
      <header className="rounded-[2rem] border border-[#371931]/10 bg-white/85 px-6 py-5 dark:border-white/10 dark:bg-[#371931]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#ead9dd] px-2.5 py-1 text-[11px] font-bold text-[#9b7b3d]">{roomTypeLabels[room.roomType]}</span>
          <span className="rounded-full bg-[#ead9dd] px-2.5 py-1 text-[11px] text-[#371931]">{room.myRole === "owner" ? "مالك" : room.myRole === "leader" ? "قائد" : "عضو"}</span>
        </div>
        <h1 className="mt-2 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">{room.title}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-[#705466]">
          <span className="flex items-center gap-2"><BookOpen className="h-4 w-4" />{room.subjectTitle}</span>
          <span className="flex items-center gap-2"><Users className="h-4 w-4" />{room.memberCount} أعضاء في الغرفة</span>
          <CohortRhythmStat roomId={room.id} />
        </div>
        <div className="mt-3 max-w-md"><RoomScheduleBanner roomId={room.id} /></div>
        <div className="mt-3"><RoomLabelChips labels={room.labels} /></div>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-[#705466]">{room.goal}</p>
      </header>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <section className="rounded-[1.6rem] border border-[#371931]/10 bg-white/85 p-4 dark:border-white/10 dark:bg-[#371931]">
          <RoomWorkspace room={room} />
        </section>
        <RoomBoard roomId={room.id} roomTitle={room.title} />
      </div>
    </>
  );
}
