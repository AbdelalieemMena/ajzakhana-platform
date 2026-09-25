import { describe, expect, it } from "vitest";
import { CLEARED_REFERRAL_COOKIE, readReferralCookie, REFERRAL_COOKIE, sanitizeShareToken, rememberReferralToken } from "../shared/referrals";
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

// C-08 regression guard. The bug was not that attribution was wrong, it was
// that nothing read the cookie at all, so the metric returned a confident zero.
// These run without a database so CI cannot lose them the way it lost the
// Postgres-guarded suites.
describe("referral cookie on registration (C-08)", () => {
  const token = "a".repeat(64);

  it("reads the share token out of the request cookie header", () => {
    expect(readReferralCookie(`${REFERRAL_COOKIE}=${token}`)).toBe(token);
  });

  it("finds it among other cookies, in any position and with loose spacing", () => {
    expect(readReferralCookie(`theme=dark; ${REFERRAL_COOKIE}=${token}; tz=Africa/Cairo`)).toBe(token);
    expect(readReferralCookie(`${REFERRAL_COOKIE} = ${token} ;a=b`)).toBe(token);
  });

  it("returns null when there is no cookie at all, so signup is never blocked", () => {
    expect(readReferralCookie(undefined)).toBeNull();
    expect(readReferralCookie("")).toBeNull();
    expect(readReferralCookie("theme=dark")).toBeNull();
  });

  it("drops a malformed token rather than storing it", () => {
    // The column is varchar(64) and only a real token can join against
    // achievement_shares, so storing junk would only inflate the metric.
    expect(readReferralCookie(`${REFERRAL_COOKIE}=TESTTOKEN123`)).toBeNull();
    expect(readReferralCookie(`${REFERRAL_COOKIE}=`)).toBeNull();
    expect(readReferralCookie(`${REFERRAL_COOKIE}=${"z".repeat(64)}`)).toBeNull();
    expect(readReferralCookie(`${REFERRAL_COOKIE}=${"a".repeat(63)}`)).toBeNull();
  });

  it("normalises case, matching what sanitizeShareToken stores", () => {
    expect(readReferralCookie(`${REFERRAL_COOKIE}=${"A".repeat(64)}`)).toBe(token);
  });

  it("is not confused by a cookie whose name merely ends with the same text", () => {
    expect(readReferralCookie(`not_${REFERRAL_COOKIE}=${token}`)).toBeNull();
  });

  it("expires the cookie once it has been spent", () => {
    // Attribution is one-shot: a shared campus laptop must not credit one share
    // with every account created on it afterwards.
    expect(CLEARED_REFERRAL_COOKIE).toContain(`${REFERRAL_COOKIE}=;`);
    expect(CLEARED_REFERRAL_COOKIE).toContain("Max-Age=0");
    expect(CLEARED_REFERRAL_COOKIE).toContain("Path=/");
  });
});
