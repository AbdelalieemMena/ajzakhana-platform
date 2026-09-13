import { describe, expect, it } from "vitest";
import { NAWAWI_HADITHS } from "../client/src/data/nawawi40";

describe("An-Nawawi Forty collection", () => {
  it("ships the complete 42-entry source collection with Arabic text", () => {
    expect(NAWAWI_HADITHS).toHaveLength(42);
    expect(NAWAWI_HADITHS[0]).toMatchObject({ id: 1, title: "الأعمال بالنيات" });
    expect(NAWAWI_HADITHS.at(-1)).toMatchObject({ id: 42, title: "سعة رحمة الله" });
    expect(NAWAWI_HADITHS.every((hadith, index) => hadith.id === index + 1 && hadith.text.length > 40)).toBe(true);
  });
});
