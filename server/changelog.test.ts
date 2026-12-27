import { describe, expect, it } from "vitest";
import {
  APP_UPDATES,
  countUnreadUpdates,
  getLatestUnreadUpdate,
  parseSeenUpdateIds,
} from "../shared/changelog";

describe("app updates changelog notifications", () => {
  it("contains unique update IDs and valid in-app links", () => {
    const ids = new Set(APP_UPDATES.map((entry) => entry.id));
    expect(ids.size).toBe(APP_UPDATES.length);
    for (const entry of APP_UPDATES) {
      expect(entry.href.startsWith("/")).toBe(true);
      expect(entry.title.trim().length).toBeGreaterThan(2);
      expect(entry.summary.trim().length).toBeGreaterThan(5);
    }
  });

  it("counts unread updates and returns the newest unread entry", () => {
    const seen = parseSeenUpdateIds(JSON.stringify([APP_UPDATES[0].id]));
    expect(countUnreadUpdates(seen)).toBe(APP_UPDATES.length - 1);
    expect(getLatestUnreadUpdate(seen)?.id).toBe(APP_UPDATES[1]?.id ?? null);
    expect(parseSeenUpdateIds("not-json").size).toBe(0);
  });
});
