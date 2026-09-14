export const ACHIEVEMENT_DEFINITIONS = {
  "first-session": { title: "البداية المباركة", description: "أتممت أول جلسة مذاكرة." },
  "five-sessions": { title: "ثبات جميل", description: "أتممت خمس جلسات مذاكرة." },
  "three-hundred-minutes": { title: "ثلاث ساعات من التركيز", description: "جمعت 300 دقيقة تركيز." },
  "ten-tasks": { title: "منجز موثوق", description: "أتممت عشر مهام." },
} as const;

export type AchievementId = keyof typeof ACHIEVEMENT_DEFINITIONS;

export function getAchievementDefinition(achievementId: string) {
  return ACHIEVEMENT_DEFINITIONS[achievementId as AchievementId] ?? null;
}

export function toPublicAchievementShare(input: {
  achievementId: string;
  title: string;
  description: string;
  userName: string | null;
  visibility: "private" | "link" | "public";
  [extra: string]: unknown;
}) {
  return {
    achievementId: input.achievementId,
    title: input.title,
    description: input.description,
    userName: input.userName,
    visibility: input.visibility,
  };
}
