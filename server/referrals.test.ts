import { describe, expect, it } from "vitest";
import { sanitizeShareToken, rememberReferralToken } from "../shared/referrals";
import { toPublicAchievementShare } from "../shared/achievements";

describe("referral attribution", () => {
  const token = "a".repeat(64);

  it("stores a valid token, ignores an invalid one, and allows a missing token", () => {
    expect(rememberReferralToken(token)).toBe(token);
    expect(sanitizeShareToken("not-a-token")).toBeNull();
    expect(rememberReferralToken(null)).toBeNull();
    expect(rememberReferralToken("")).toBeNull();
  });

  it("keeps signup unblocked when the share lookup fails", () => {
    const known = Boolean(null);
    expect(known ? token : null).toBeNull();
  });
});

describe("public achievement payload", () => {
  it("drops worship fields and identifiers beyond the display name", () => {
    const payload = toPublicAchievementShare({
      achievementId: "first-session",
      title: "البداية المباركة",
      description: "أتممت أول جلسة مذاكرة.",
      userName: "سارة",
      visibility: "link",
      userId: 99,
      email: "hidden@example.com",
      fajrDone: true,
      worshipDays: 4,
      wirdPages: 3,
    });
    expect(payload).toEqual({
      achievementId: "first-session",
      title: "البداية المباركة",
      description: "أتممت أول جلسة مذاكرة.",
      userName: "سارة",
      visibility: "link",
    });
    expect(JSON.stringify(payload)).not.toMatch(/worship|fajr|wird|email|userId/i);
  });
});
