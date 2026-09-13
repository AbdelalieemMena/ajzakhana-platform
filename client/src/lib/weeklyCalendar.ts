export type StudyCalendarItem = {
  id: number;
  title: string;
  itemType: string;
  scheduledFor: Date | null;
  subjectTitle: string;
  subjectColor: string;
};

export function startOfWeek(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  const offset = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - offset);
  return result;
}

export function buildWeekDays(anchor: Date) {
  const start = startOfWeek(anchor);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

export function sameCalendarDay(left: Date, right: Date) {
  return left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth() && left.getDate() === right.getDate();
}

export function flattenStudyItems(subjects: Array<{ title: string; color: string; items: Array<{ id: number; title: string; itemType: string; scheduledFor: Date | null }> }>) {
  return subjects.flatMap((subject) => subject.items.map((item) => ({ ...item, subjectTitle: subject.title, subjectColor: subject.color })));
}
