export const DEFAULT_LECTURE_TARGET_MINUTES = 120;
export const QUICK_SESSION_MINUTES = 25;

export function lectureProgressPercent(
  focusMinutes: number,
  targetMinutes = DEFAULT_LECTURE_TARGET_MINUTES
) {
  const target = Math.max(1, targetMinutes || DEFAULT_LECTURE_TARGET_MINUTES);
  return Math.min(100, Math.round((Math.max(0, focusMinutes) / target) * 100));
}

export function lectureMilestone(
  previousPercent: number,
  nextPercent: number
): 50 | 100 | null {
  if (previousPercent < 100 && nextPercent >= 100) return 100;
  if (previousPercent < 50 && nextPercent >= 50) return 50;
  return null;
}

export function lectureMilestoneCopy(milestone: 50 | 100) {
  if (milestone === 100) {
    return {
      title: "وصلت الهدف",
      body: "أتممت وقت المحاضرة الذي رسمته لنفسك. هذا ثبات يُبنى عليه.",
    };
  }
  return {
    title: "منتصف الطريق",
    body: "بلغت نصف الوقت المستهدف. أكمل بهدوء، والجلسة التالية أقرب مما تظن.",
  };
}

type FocusHistorySession = {
  id: number;
  subjectItemId: number | null;
  durationMinutes: number;
  completedAt: Date;
  goal: string;
};

export function attachLectureFocus<T extends { id: number; targetMinutes?: number | null }>(
  items: T[],
  sessions: FocusHistorySession[]
) {
  return items.map(item => {
    const itemSessions = sessions.filter(
      session => session.subjectItemId === item.id
    );
    const focusMinutes = itemSessions.reduce(
      (sum, session) => sum + session.durationMinutes,
      0
    );
    const targetMinutes =
      item.targetMinutes ?? DEFAULT_LECTURE_TARGET_MINUTES;
    return {
      ...item,
      targetMinutes,
      focusMinutes,
      progressPercent: lectureProgressPercent(focusMinutes, targetMinutes),
      focusHistory: itemSessions,
    };
  });
}
