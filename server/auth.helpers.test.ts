import { describe, expect, it } from "vitest";
import {
  evaluatePasswordStrength,
  isPasswordResetToken,
  safeRedirectAfterLogin,
} from "../shared/authHelpers";
import { passwordResetMessage } from "../shared/telegram";

describe("auth UX helpers", () => {
  it("allows only safe relative redirect targets after login", () => {
    expect(safeRedirectAfterLogin("/rooms/12")).toBe("/rooms/12");
    expect(safeRedirectAfterLogin("/settings?tab=security")).toBe("/settings?tab=security");
    expect(safeRedirectAfterLogin("https://evil.example")).toBe("/today");
    expect(safeRedirectAfterLogin("//evil.example")).toBe("/today");
    expect(safeRedirectAfterLogin("/login")).toBe("/today");
    expect(safeRedirectAfterLogin("/api/trpc/auth.me")).toBe("/today");
    expect(safeRedirectAfterLogin(null)).toBe("/today");
  });

  it("validates password reset token format strictly", () => {
    expect(isPasswordResetToken("a".repeat(32))).toBe(true);
    expect(isPasswordResetToken("short")).toBe(false);
    expect(isPasswordResetToken("bad spaces " + "a".repeat(20))).toBe(false);
    expect(isPasswordResetToken(null)).toBe(false);
  });

  it("rates password strength clearly", () => {
    expect(evaluatePasswordStrength("12345").level).toBe("weak");
    expect(evaluatePasswordStrength("abcdefgh").level).toBe("weak");
    expect(evaluatePasswordStrength("abcd1234").level).toBe("medium");
    expect(evaluatePasswordStrength("StrongPass#2026").level).toBe("strong");
  });

  it("builds a Telegram password reset message with a single CTA button", () => {
    const url = "https://ajzakhana-platform.vercel.app/login?reset=tok123";
    const msg = passwordResetMessage({ resetUrl: url });
    expect(msg.text).toContain("١٥ دقيقة");
    expect(msg.buttons[0][0].url).toBe(url);
  });
});
