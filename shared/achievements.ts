export const ACHIEVEMENT_DEFINITIONS = {
  "first-session": { title: "البداية المباركة", description: "أتممت أول جلسة مذاكرة." },
  "five-sessions": { title: "ثبات جميل", description: "أتممت خمس جلسات مذاكرة." },
  "three-hundred-minutes": { title: "ثلاث ساعات من التركيز", description: "جمعت 300 دقيقة تركيز." },
  "ten-tasks": { title: "منجز موثوق", description: "أتممت عشر مهام." },
  "good-guide": { title: "دالّ على الخير", description: "انضم طالب أو رفيق لأجزخانة عن طريق رابط دعوتك." },
} as const;

export type AchievementId = keyof typeof ACHIEVEMENT_DEFINITIONS;

export function getAchievementDefinition(achievementId: string) {
  return ACHIEVEMENT_DEFINITIONS[achievementId as AchievementId] ?? null;
}

/**
 * Picks the next unlocked achievement that has neither been shared publicly
 * nor dismissed by the student on this device. Prefers the latest unlocked
 * badge so newer milestones are celebrated ahead of older ones.
 */
export function pickSharePromptAchievement<
  T extends { id: string; unlocked: boolean },
>(
  achievements: readonly T[] | undefined | null,
  shares: readonly { achievementId: string; shareToken?: string | null; visibility: string }[] | undefined | null,
  dismissedIds: ReadonlySet<string>
): T | null {
  if (!achievements?.length) return null;
  const sharedPublicly = new Set(
    (shares ?? [])
      .filter((share) => Boolean(share.shareToken) && share.visibility !== "private")
      .map((share) => share.achievementId)
  );
  for (let i = achievements.length - 1; i >= 0; i -= 1) {
    const candidate = achievements[i];
    if (!candidate.unlocked) continue;
    if (sharedPublicly.has(candidate.id)) continue;
    if (dismissedIds.has(candidate.id)) continue;
    return candidate;
  }
  return null;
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
