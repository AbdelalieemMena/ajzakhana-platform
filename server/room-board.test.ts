import { describe, expect, it } from "vitest";
import {
  appendMeetingNotesBlock,
  blocksForTemplate,
  buildRoomBoardExportHtml,
  canManageRoomBoardTree,
  createBoardBlock,
  defaultRoomBoardBlocks,
  ROOM_BOARD_PAGE_LIMIT,
  sanitizeRoomBoardBlocks,
  searchRoomBoardPages,
} from "../shared/roomBoard";

describe("room board blocks", () => {
  it("keeps a default living minutes page and drops unknown block types", () => {
    const cleaned = sanitizeRoomBoardBlocks([
      { id: "keep", type: "heading", text: "الجهاز العصبي" },
      { id: "drop", type: "video", text: "nope" },
      { type: "exam", text: "احفظ التعريف" },
    ]);
    expect(cleaned[0]).toMatchObject({ id: "keep", type: "heading", text: "الجهاز العصبي" });
    expect(cleaned.some((block) => block.type === "exam")).toBe(true);
    expect(cleaned.some((block) => block.type === "video")).toBe(false);
    expect(defaultRoomBoardBlocks()[0]?.type).toBe("heading");
    expect(ROOM_BOARD_PAGE_LIMIT).toBe(20);
  });

  it("appends a completed session as dated heading and quote", () => {
    const next = appendMeetingNotesBlock([createBoardBlock("paragraph", { text: "سابق" })], {
      goal: "حل مسائل",
      notes: "راجعنا الفصل الثالث",
      at: new Date("2026-09-13T18:00:00"),
    });
    expect(next.some((block) => block.type === "heading" && block.text.includes("محضر جلسة"))).toBe(true);
    expect(next.some((block) => block.type === "quote" && block.text === "حل مسائل")).toBe(true);
    expect(next.some((block) => block.text === "راجعنا الفصل الثالث")).toBe(true);
    expect(canManageRoomBoardTree("member")).toBe(false);
    expect(canManageRoomBoardTree("leader")).toBe(true);
  });

  it("builds exam-week templates, searches pages, and exports a quiet PDF document", () => {
    const examBlocks = blocksForTemplate("exam_week");
    expect(examBlocks.some((block) => block.type === "exam_table")).toBe(true);
    expect(blocksForTemplate("first_lecture")[0]?.text).toBe("أول محاضرة");
    expect(blocksForTemplate("capstone").some((block) => block.text === "واجهة")).toBe(true);
    const hits = searchRoomBoardPages(
      [{ id: 1, title: "أسبوع امتحان", blocks: examBlocks }],
      "امتحان"
    );
    expect(hits[0]?.pageId).toBe(1);
    const html = buildRoomBoardExportHtml({
      roomTitle: "مراجعة جماعية",
      pages: [{ title: "أسبوع امتحان", kind: "exam", blocks: examBlocks }],
    });
    expect(html).toContain("المادة");
    expect(html).toContain("من يلخّص");
    expect(html).toContain("dir=\"rtl\"");
    expect(html).not.toContain("watermark");
    expect(html).not.toContain("notion");
  });
});
