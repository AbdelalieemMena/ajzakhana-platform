import { describe, expect, it } from "vitest";
import { pickSharePromptAchievement } from "../shared/achievements";

describe("achievement share prompt selection", () => {
  const unlocked = [
    { id: "first-session", title: "البداية المباركة", description: "أول جلسة", unlocked: true },
    { id: "five-sessions", title: "ثبات جميل", description: "خمس جلسات", unlocked: true },
    { id: "three-hundred-minutes", title: "ثلاث ساعات", description: "300 دقيقة", unlocked: false },
  ];

  it("prefers the newest unlocked unshared achievement", () => {
    const picked = pickSharePromptAchievement(unlocked, [], new Set());
    expect(picked?.id).toBe("five-sessions");
  });

  it("skips publicly shared and dismissed achievements", () => {
    const picked = pickSharePromptAchievement(
      unlocked,
      [{ achievementId: "five-sessions", shareToken: "tok_123", visibility: "link" }],
      new Set()
    );
    expect(picked?.id).toBe("first-session");

    const none = pickSharePromptAchievement(
      unlocked,
      [{ achievementId: "five-sessions", shareToken: "tok_123", visibility: "link" }],
      new Set(["first-session"])
    );
    expect(none).toBeNull();
  });

  it("still offers a private share record because it is not shared yet", () => {
    const picked = pickSharePromptAchievement(
      unlocked,
      [{ achievementId: "five-sessions", shareToken: "tok_123", visibility: "private" }],
      new Set()
    );
    expect(picked?.id).toBe("five-sessions");
  });
});
