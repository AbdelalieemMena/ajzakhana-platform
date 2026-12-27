import { describe, expect, it } from "vitest";
import {
  AZHAR_LIGHT_HUMOR,
  GENERAL_LIGHT_HUMOR,
  dailySeed,
  isAzharProfile,
  pickHumorLine,
} from "../shared/azharSupport";

describe("azhar support helpers", () => {
  it("detects Azhar university, colleges, and institutes accurately", () => {
    expect(isAzharProfile({ userCategory: "student", university: "جامعة الأزهر", college: "كلية الهندسة" })).toBe(true);
    expect(isAzharProfile({ userCategory: "student", studentLevel: "high_school", university: "معهد ميت يزيد" })).toBe(true);
    expect(isAzharProfile({ userCategory: "student", studentLevel: "high_school", highSchoolTrack: "أزهري علمي" })).toBe(true);
    expect(isAzharProfile({ userCategory: "student", university: "جامعة القاهرة", college: "كلية الشريعة والقانون" })).toBe(true);
  });

  it("does not misclassify general students, technical institutes, or graduates", () => {
    expect(isAzharProfile({ userCategory: "student", university: "جامعة القاهرة", college: "كلية الطب البشري" })).toBe(false);
    expect(isAzharProfile({ userCategory: "student", university: "معهد هندسي / تكنولوجي" })).toBe(false);
    expect(isAzharProfile({ userCategory: "graduate", university: "جامعة الأزهر" })).toBe(false);
    expect(isAzharProfile(null)).toBe(false);
  });

  it("picks rotating lighthearted lines deterministically for both groups", () => {
    const seed = dailySeed("2026-12-27");
    expect(AZHAR_LIGHT_HUMOR).toContain(pickHumorLine(true, seed));
    expect(GENERAL_LIGHT_HUMOR).toContain(pickHumorLine(false, seed));
  });
});
