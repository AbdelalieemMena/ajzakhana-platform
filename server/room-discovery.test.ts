import { createElement } from "react";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  formatRoomLabelInput,
  normalizeRoomLabel,
  normalizeRoomLabels,
  parseRoomLabelInput,
  parseRoomLabels,
  ROOM_LABEL_MAX_COUNT,
  ROOM_LABEL_MAX_LENGTH,
  ROOM_LABEL_SUGGESTIONS,
  serializeRoomLabels,
} from "../shared/roomLabels";
import {
  describeNarrowing,
  isSameCollege,
  narrowSuggestions,
  normalizeScopeValue,
  sameScopeValue,
  type DiscoveryScope,
} from "../shared/roomDiscovery";
import { studyRoomInput, studyRoomLabelsInput } from "./product.validation";
import { RoomLabelChips } from "../client/src/pages/rooms/RoomLabels";

const scope = (college: string, department: string, academicYear: string): DiscoveryScope => ({
  college,
  department,
  academicYear,
});

const candidate = (id: number, value: DiscoveryScope) => ({ id, scope: value });

describe("room labels", () => {
  it("normalizes a typed label instead of rejecting it", () => {
    expect(normalizeRoomLabel("  هندسة  ")).toBe("هندسة");
    expect(normalizeRoomLabel("امتحان    نهائي")).toBe("امتحان نهائي");
    expect(normalizeRoomLabel("a".repeat(80))).toHaveLength(ROOM_LABEL_MAX_LENGTH);
  });

  it("drops empties, dedupes case-insensitively, and caps the count", () => {
    expect(normalizeRoomLabels(["هندسة", " هندسة ", "", "  ", "طب"])).toEqual(["هندسة", "طب"]);
    expect(normalizeRoomLabels(["Math", "math", "MATH"])).toEqual(["Math"]);
    // A single character is a slip, not a label.
    expect(normalizeRoomLabels(["ط"])).toEqual([]);
    expect(normalizeRoomLabels(["a", 1, null, "طب"])).toEqual(["طب"]);
    const many = Array.from({ length: 12 }, (_, index) => `تخصص ${index}`);
    expect(normalizeRoomLabels(many)).toHaveLength(ROOM_LABEL_MAX_COUNT);
    expect(normalizeRoomLabels("not an array")).toEqual([]);
  });

  it("reads and writes the line the create form types", () => {
    expect(parseRoomLabelInput("هندسة، امتحان نهائي")).toEqual(["هندسة", "امتحان نهائي"]);
    // Both the Arabic comma and the Latin one, because keyboards differ.
    expect(parseRoomLabelInput("هندسة, طب")).toEqual(["هندسة", "طب"]);
    expect(parseRoomLabelInput("  ")).toEqual([]);
    expect(formatRoomLabelInput(["هندسة", "طب"])).toBe("هندسة، طب");
    expect(parseRoomLabelInput(formatRoomLabelInput(["هندسة", "طب"]))).toEqual(["هندسة", "طب"]);
  });

  it("survives a column that predates the feature or was written by hand", () => {
    expect(parseRoomLabels(null)).toEqual([]);
    expect(parseRoomLabels("")).toEqual([]);
    expect(parseRoomLabels("not json")).toEqual([]);
    expect(parseRoomLabels('{"a":1}')).toEqual([]);
    expect(parseRoomLabels(serializeRoomLabels(["هندسة", "هندسة", "طب"]))).toEqual(["هندسة", "طب"]);
    expect(serializeRoomLabels([])).toBe("[]");
  });

  it("accepts labels on creation and on edit, and refuses more than the cap", () => {
    const created = studyRoomInput.safeParse({ subjectId: 1, roomType: "course", title: "غرفة", goal: "هدف", labels: ["هندسة"] });
    expect(created.success).toBe(true);
    // Optional: a room without labels is still a valid room.
    expect(studyRoomInput.safeParse({ subjectId: 1, roomType: "course", title: "غرفة", goal: "هدف" }).success).toBe(true);
    expect(studyRoomLabelsInput.safeParse({ roomId: 1, labels: [] }).success).toBe(true);
    expect(
      studyRoomLabelsInput.safeParse({ roomId: 1, labels: Array.from({ length: ROOM_LABEL_MAX_COUNT + 1 }, () => "تخصص") }).success
    ).toBe(false);
  });

  it("renders the chips a card shows, and nothing at all when there are none", () => {
    const html = renderToStaticMarkup(createElement(RoomLabelChips, { labels: ["هندسة", "مشروع تخرج"] }));
    expect(html).toContain("هندسة");
    expect(html).toContain("مشروع تخرج");
    expect(renderToStaticMarkup(createElement(RoomLabelChips, { labels: [] }))).toBe("");
    // The suggested chips are academic, and stay a short list.
    expect(ROOM_LABEL_SUGGESTIONS.length).toBeLessThanOrEqual(12);
    expect(ROOM_LABEL_SUGGESTIONS).toContain("مشروع تخرج");
  });
});

describe("college-scoped discovery", () => {
  it("treats spacing and case as the same college, and blank as no college", () => {
    expect(normalizeScopeValue("  كلية  الهندسة ")).toBe("كلية الهندسة");
    expect(sameScopeValue("كلية الهندسة", "كلية  الهندسة")).toBe(true);
    expect(sameScopeValue("", "")).toBe(false);
    expect(sameScopeValue(null, undefined)).toBe(false);
    expect(isSameCollege(scope("هندسة", "مدني", "الثالثة"), scope("هندسة", "عمارة", "الأولى"))).toBe(true);
    expect(isSameCollege(scope("هندسة", "مدني", "الثالثة"), scope("طب", "مدني", "الثالثة"))).toBe(false);
  });

  it("never lets another college in, whatever the department says", () => {
    const viewer = scope("هندسة", "حاسبات", "الثالثة");
    const { rooms } = narrowSuggestions(viewer, [
      candidate(1, scope("هندسة", "حاسبات", "الثالثة")),
      candidate(2, scope("طب", "حاسبات", "الثالثة")),
      candidate(3, scope("تجارة", "حاسبات", "الثالثة")),
    ]);
    expect(rooms.map((room) => room.id)).toEqual([1]);
  });

  it("narrows to department, then year, only while something is left", () => {
    const viewer = scope("هندسة", "حاسبات", "الثالثة");

    // Department and year both match for some: narrow all the way.
    const tight = narrowSuggestions(viewer, [
      candidate(1, scope("هندسة", "حاسبات", "الثالثة")),
      candidate(2, scope("هندسة", "حاسبات", "الأولى")),
      candidate(3, scope("هندسة", "مدني", "الثالثة")),
    ]);
    expect(tight.narrowedBy).toBe("year");
    expect(tight.rooms.map((room) => room.id)).toEqual([1]);

    // Department matches but no year does: stop at department rather than
    // showing an empty list.
    const midway = narrowSuggestions(viewer, [
      candidate(2, scope("هندسة", "حاسبات", "الأولى")),
      candidate(3, scope("هندسة", "مدني", "الثالثة")),
    ]);
    expect(midway.narrowedBy).toBe("department");
    expect(midway.rooms.map((room) => room.id)).toEqual([2]);

    // No department matches: the whole college is better than nothing.
    const wide = narrowSuggestions(viewer, [
      candidate(3, scope("هندسة", "مدني", "الثالثة")),
      candidate(4, scope("هندسة", "عمارة", "الأولى")),
    ]);
    expect(wide.narrowedBy).toBe("college");
    expect(wide.rooms.map((room) => room.id)).toEqual([3, 4]);

    expect(narrowSuggestions(viewer, []).rooms).toEqual([]);
  });

  it("says which scope the list came from", () => {
    const viewer = scope("كلية الهندسة", "حاسبات", "الثالثة");
    expect(describeNarrowing("college", viewer)).toBe("كلية الهندسة");
    expect(describeNarrowing("department", viewer)).toBe("حاسبات");
    expect(describeNarrowing("year", viewer)).toBe("حاسبات · الثالثة");
  });
});
