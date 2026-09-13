import { describe, expect, it } from "vitest";
import { formatLinkedFocusSession, productEmptyCopy } from "../client/src/lib/productPresentation";

describe("product presentation states", () => {
  it("formats a linked material session with its goal, duration, and study item", () => {
    expect(formatLinkedFocusSession({ goal: "تلخيص المحاضرة", durationMinutes: 50, studyItemTitle: "محاضرة 1" })).toEqual({
      label: "تلخيص المحاضرة · محاضرة 1",
      duration: "50 د",
    });
  });

  it("provides explicit empty states for Canvas and the rest wheel", () => {
    expect(productEmptyCopy.canvas.title).toContain("بطاقة");
    expect(productEmptyCopy.canvas.description).toContain("فكرة");
    expect(productEmptyCopy.rest).toContain("العجلة");
  });
});
