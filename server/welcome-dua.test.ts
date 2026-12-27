import { describe, expect, it } from "vitest";
import { WELCOME_DUAS, pickWelcomeDua } from "../shared/welcomeDua";

describe("welcome prophetic dua", () => {
  it("contains authentic non-empty Arabic prayers with sources", () => {
    expect(WELCOME_DUAS.length).toBeGreaterThanOrEqual(4);
    for (const dua of WELCOME_DUAS) {
      expect(dua.text).toContain("اللَّهُمَّ");
      expect(dua.source.trim().length).toBeGreaterThan(3);
      expect(dua.note.trim().length).toBeGreaterThan(5);
    }
  });

  it("picks prayers deterministically and rotates with offset", () => {
    const first = pickWelcomeDua(57, 0);
    const second = pickWelcomeDua(57, 1);
    expect(first.id).not.toBe(second.id);
    expect(pickWelcomeDua(null, 0).id).toBe(WELCOME_DUAS[0].id);
  });
});
