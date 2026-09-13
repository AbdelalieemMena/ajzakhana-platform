export function formatLinkedFocusSession(session: {
  goal: string;
  durationMinutes: number;
  studyItemTitle: string | null;
}) {
  return {
    label: `${session.goal}${session.studyItemTitle ? ` · ${session.studyItemTitle}` : ""}`,
    duration: `${session.durationMinutes} د`,
  };
}

export const productEmptyCopy = {
  canvas: {
    title: "مساحتك تبدأ ببطاقة",
    description: "اكتب فكرة، هدفًا، أو رابطًا تريد الرجوع إليه.",
  },
  rest: "لف العجلة أو اختر بطاقة راحة لتبدأ استراحة مقصودة.",
};
