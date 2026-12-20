import { describe, expect, it } from "vitest";
import { INSTALL_DISMISS_TTL, isRecentlyDismissed, shouldOfferInstall } from "../client/src/lib/installPrompt";

describe("mobile install prompt policy", () => {
  it("offers installation on a mobile browser before dismissal", () => {
    expect(shouldOfferInstall({ mobile: true, standalone: false, dismissedAt: null, now: 10_000 })).toBe(true);
  });

  it("does not offer installation on desktop without a browser prompt or an already installed app", () => {
    expect(shouldOfferInstall({ mobile: false, standalone: false, dismissedAt: null })).toBe(false);
    expect(shouldOfferInstall({ mobile: true, standalone: true, dismissedAt: null })).toBe(false);
    expect(shouldOfferInstall({ mobile: false, standalone: true, dismissedAt: null, desktopPromptReady: true })).toBe(false);
  });

  it("offers installation on desktop when the browser fires beforeinstallprompt", () => {
    expect(shouldOfferInstall({ mobile: false, standalone: false, dismissedAt: null, desktopPromptReady: true })).toBe(true);
  });

  it("respects dismissal for two weeks and reopens after the TTL", () => {
    const dismissedAt = String(50_000);
    expect(isRecentlyDismissed(dismissedAt, 50_000 + INSTALL_DISMISS_TTL - 1)).toBe(true);
    expect(shouldOfferInstall({ mobile: true, standalone: false, dismissedAt, now: 50_000 + INSTALL_DISMISS_TTL - 1 })).toBe(false);
    expect(isRecentlyDismissed(dismissedAt, 50_000 + INSTALL_DISMISS_TTL)).toBe(false);
    expect(shouldOfferInstall({ mobile: true, standalone: false, dismissedAt, now: 50_000 + INSTALL_DISMISS_TTL })).toBe(true);
  });

  it("treats missing or invalid storage values as not dismissed", () => {
    expect(isRecentlyDismissed(null, 10_000)).toBe(false);
    expect(isRecentlyDismissed("not-a-timestamp", 10_000)).toBe(false);
    expect(shouldOfferInstall({ mobile: true, standalone: false, dismissedAt: "not-a-timestamp", now: 10_000 })).toBe(true);
  });
});
