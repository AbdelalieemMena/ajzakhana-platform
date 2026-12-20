export const activityLabels: Record<string, string> = {
  study: "مذاكرة",
  review: "مراجعة",
  problem_set: "حل مسائل",
  project: "مشروع",
  reading: "قراءة",
  planning: "تخطيط",
};

export const roomTypeLabels = {
  course: "مقرر دراسي",
  capstone: "مشروع تخرج",
} as const;

export const pageKindLabels = {
  lecture: "محاضرة",
  exam: "امتحان",
  project: "مشروع",
} as const;

export type RoomGoal = { id: number; title: string; isDone: boolean };

export type RoomSummary = {
  id: number;
  title: string;
  subjectTitle: string;
  roomType: "course" | "capstone";
  goal: string;
  labels: string[];
  isDiscoverable?: boolean;
  inviteCode: string;
  myRole: "owner" | "leader" | "member";
  memberCount: number;
  goals: RoomGoal[];
  completionPercent: number;
  completedGoalCount: number;
  goalCount: number;
};

export type SuggestedRoom = {
  id: number;
  title: string;
  roomType: "course" | "capstone";
  labels: string[];
  subjectTitle: string | null;
  leaderName: string | null;
  department: string;
  academicYear: string;
  memberCount: number;
};

export function formatRoomTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = Math.max(0, totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function copyInviteCode(code: string, toast: { success: (message: string) => void; error: (message: string) => void }) {
  void navigator.clipboard.writeText(code).then(
    () => toast.success("نُسخ كود الدعوة. ابعتْه لثلاثة من دفعتك."),
    () => toast.error("تعذر نسخ الكود. انسخه يدويًا.")
  );
}
