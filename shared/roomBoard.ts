export const ROOM_BOARD_PAGE_LIMIT = 20;
export const ROOM_BOARD_BLOCK_LIMIT = 80;
export const ROOM_BOARD_TEXT_MAX = 2_000;
export const ROOM_BOARD_PRESENCE_MS = 45_000;

export const ROOM_BOARD_BLOCK_TYPES = [
  "heading",
  "paragraph",
  "bullets",
  "tasks",
  "divider",
  "toggle",
  "quote",
  "exam",
  "lecture",
  "exam_table",
] as const;

export const ROOM_BOARD_TEMPLATE_IDS = ["first_lecture", "exam_week", "capstone"] as const;

export const ROOM_BOARD_PAGE_KINDS = ["lecture", "exam", "project"] as const;

export type RoomBoardBlockType = (typeof ROOM_BOARD_BLOCK_TYPES)[number];
export type RoomBoardPageKind = (typeof ROOM_BOARD_PAGE_KINDS)[number];
export type RoomBoardRole = "owner" | "leader" | "member";
export type RoomBoardTemplateId = (typeof ROOM_BOARD_TEMPLATE_IDS)[number];

export type RoomBoardExamRow = {
  id: string;
  subject: string;
  date: string;
  assigneeId: number | null;
};

export type RoomBoardBlock = {
  id: string;
  type: RoomBoardBlockType;
  text: string;
  detail?: string;
  done?: boolean;
  lectureId?: number | null;
  assigneeId?: number | null;
  rows?: RoomBoardExamRow[];
};

export type RoomBoardSearchHit = {
  pageId: number;
  pageTitle: string;
  snippet: string;
};

export function createBoardId(): string {
  return `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function createBoardBlock(
  type: RoomBoardBlockType,
  extras: Partial<Omit<RoomBoardBlock, "id" | "type">> = {}
): RoomBoardBlock {
  return {
    id: createBoardId(),
    type,
    text: extras.text ?? "",
    detail: extras.detail ?? "",
    done: extras.done ?? false,
    lectureId: extras.lectureId ?? null,
    assigneeId: extras.assigneeId ?? null,
    rows: extras.rows ?? (type === "exam_table" ? emptyExamRows() : []),
  };
}

export function emptyExamRows(count = 3): RoomBoardExamRow[] {
  return Array.from({ length: count }, () => ({
    id: createBoardId(),
    subject: "",
    date: "",
    assigneeId: null,
  }));
}

export function defaultRoomBoardBlocks(): RoomBoardBlock[] {
  return [
    createBoardBlock("heading", { text: "محضر الغرفة" }),
    createBoardBlock("paragraph", { text: "اكتبوا هنا ما يبقى بعد الجلسة: تعريف، مسألة، أو قرار الدفعة." }),
  ];
}

export function canEditRoomBoard(role: RoomBoardRole): boolean {
  return role === "owner" || role === "leader" || role === "member";
}

export function canManageRoomBoardTree(role: RoomBoardRole): boolean {
  return role === "owner" || role === "leader";
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.slice(0, ROOM_BOARD_TEXT_MAX) : fallback;
}

function isBlockType(value: unknown): value is RoomBoardBlockType {
  return typeof value === "string" && (ROOM_BOARD_BLOCK_TYPES as readonly string[]).includes(value);
}

export function sanitizeRoomBoardBlocks(input: unknown): RoomBoardBlock[] {
  if (!Array.isArray(input)) return defaultRoomBoardBlocks();
  const blocks: RoomBoardBlock[] = [];
  for (const item of input.slice(0, ROOM_BOARD_BLOCK_LIMIT)) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    if (!isBlockType(row.type)) continue;
    const id = typeof row.id === "string" && row.id.trim() ? row.id.slice(0, 40) : createBoardId();
    const lectureId =
      typeof row.lectureId === "number" && Number.isInteger(row.lectureId) && row.lectureId > 0
        ? row.lectureId
        : null;
    const assigneeId =
      typeof row.assigneeId === "number" && Number.isInteger(row.assigneeId) && row.assigneeId > 0
        ? row.assigneeId
        : null;
    blocks.push({
      id,
      type: row.type,
      text: asString(row.text),
      detail: asString(row.detail),
      done: Boolean(row.done),
      lectureId,
      assigneeId,
      rows: row.type === "exam_table" ? sanitizeExamRows(row.rows) : [],
    });
  }
  return blocks.length ? blocks : defaultRoomBoardBlocks();
}

export function appendMeetingNotesBlock(
  blocks: RoomBoardBlock[],
  input: { goal: string; notes: string; at: Date }
): RoomBoardBlock[] {
  const when = input.at.toLocaleString("ar-EG");
  const next = [
    ...sanitizeRoomBoardBlocks(blocks),
    createBoardBlock("heading", { text: `محضر جلسة · ${when}` }),
    createBoardBlock("quote", { text: input.goal }),
  ];
  if (input.notes.trim()) {
    next.push(createBoardBlock("paragraph", { text: input.notes.trim() }));
  }
  return next.slice(0, ROOM_BOARD_BLOCK_LIMIT);
}

export function parsePageKind(value: unknown): RoomBoardPageKind {
  return value === "exam" || value === "project" ? value : "lecture";
}

export function parseBoardTemplateId(value: unknown): RoomBoardTemplateId | null {
  return typeof value === "string" && (ROOM_BOARD_TEMPLATE_IDS as readonly string[]).includes(value)
    ? (value as RoomBoardTemplateId)
    : null;
}

function sanitizeExamRows(value: unknown): RoomBoardExamRow[] {
  if (!Array.isArray(value)) return emptyExamRows();
  const rows: RoomBoardExamRow[] = [];
  for (const item of value.slice(0, 12)) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    rows.push({
      id: typeof row.id === "string" && row.id.trim() ? row.id.slice(0, 40) : createBoardId(),
      subject: asString(row.subject),
      date: asString(row.date, "").slice(0, 16),
      assigneeId:
        typeof row.assigneeId === "number" && Number.isInteger(row.assigneeId) && row.assigneeId > 0
          ? row.assigneeId
          : null,
    });
  }
  return rows.length ? rows : emptyExamRows();
}

export const ROOM_BOARD_TEMPLATES: Array<{
  id: RoomBoardTemplateId;
  title: string;
  kind: RoomBoardPageKind;
  hint: string;
}> = [
  { id: "first_lecture", title: "أول محاضرة", kind: "lecture", hint: "تعريف ومهمة تلخيص" },
  { id: "exam_week", title: "أسبوع امتحان", kind: "exam", hint: "جدول المادة والتاريخ ومن يلخّص" },
  { id: "capstone", title: "مشروع تخرج", kind: "project", hint: "هدف الأسبوع ومهام الفريق" },
];

export function blocksForTemplate(id: RoomBoardTemplateId): RoomBoardBlock[] {
  if (id === "first_lecture") {
    return [
      createBoardBlock("heading", { text: "أول محاضرة" }),
      createBoardBlock("paragraph", { text: "ماذا أخذنا اليوم؟ اكتبوا الخلاصة للدفعة." }),
      createBoardBlock("toggle", { text: "التعريف الأساس", detail: "" }),
      createBoardBlock("exam", { text: "مهم للامتحان من هذه المحاضرة" }),
      createBoardBlock("tasks", { text: "من يلخّص المحاضرة قبل الجلسة القادمة؟" }),
      createBoardBlock("lecture"),
    ];
  }
  if (id === "exam_week") {
    return [
      createBoardBlock("heading", { text: "أسبوع الامتحان" }),
      createBoardBlock("paragraph", { text: "المادة، الموعد، ومن يلخّص لكل اختبار." }),
      createBoardBlock("exam_table"),
      createBoardBlock("exam", { text: "ما لن ننساه في ليلة الاختبار" }),
      createBoardBlock("tasks", { text: "تجميع الملخصات في ملف واحد" }),
    ];
  }
  return [
    createBoardBlock("heading", { text: "مشروع التخرج" }),
    createBoardBlock("paragraph", { text: "هدف هذا الأسبوع للفريق." }),
    createBoardBlock("tasks", { text: "واجهة" }),
    createBoardBlock("tasks", { text: "قاعدة البيانات" }),
    createBoardBlock("tasks", { text: "مراجعة" }),
    createBoardBlock("quote", { text: "قرار الدفعة يُكتب هنا." }),
  ];
}

export function searchRoomBoardPages(
  pages: Array<{ id: number; title: string; blocks: RoomBoardBlock[] }>,
  query: string
): RoomBoardSearchHit[] {
  const needle = query.trim();
  if (needle.length < 2) return [];
  const hits: RoomBoardSearchHit[] = [];
  for (const page of pages) {
    const haystacks = [
      page.title,
      ...page.blocks.flatMap((block) => [
        block.text,
        block.detail ?? "",
        ...(block.rows ?? []).map((row) => `${row.subject} ${row.date}`),
      ]),
    ];
    const match = haystacks.find((item) => item.includes(needle));
    if (!match) continue;
    hits.push({
      pageId: page.id,
      pageTitle: page.title,
      snippet: match.slice(0, 80),
    });
  }
  return hits.slice(0, 12);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildRoomBoardExportHtml(input: {
  roomTitle: string;
  pages: Array<{ title: string; kind: RoomBoardPageKind; blocks: RoomBoardBlock[] }>;
  names?: Record<number, string>;
}): string {
  const pages = input.pages
    .map((page) => {
      const body = page.blocks
        .map((block) => {
          if (block.type === "divider") return "<hr />";
          if (block.type === "exam_table") {
            const rows = (block.rows ?? [])
              .map((row) => `<tr><td>${escapeHtml(row.subject)}</td><td dir="ltr">${escapeHtml(row.date)}</td><td>${escapeHtml(row.assigneeId ? input.names?.[row.assigneeId] ?? "رفيق" : "—")}</td></tr>`)
              .join("");
            return `<table><thead><tr><th>المادة</th><th>التاريخ</th><th>من يلخّص</th></tr></thead><tbody>${rows}</tbody></table>`;
          }
          if (block.type === "toggle") {
            return `<p><strong>${escapeHtml(block.text)}</strong><br />${escapeHtml(block.detail ?? "")}</p>`;
          }
          const tag = block.type === "heading" ? "h2" : "p";
          return `<${tag}>${escapeHtml(block.text)}</${tag}>`;
        })
        .join("");
      return `<section><h1>${escapeHtml(page.title)}</h1>${body}</section>`;
    })
    .join("");
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8" /><title>${escapeHtml(input.roomTitle)}</title>
<style>
  body { margin: 32px; color: #371931; background: #fff3e5; font-family: "Lyon", "Georgia", serif; }
  h1, h2 { font-family: "Zain", "Georgia", serif; font-weight: 500; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  th, td { border: 1px solid #ead9dd; padding: 8px; text-align: right; }
  hr { border: 0; border-top: 1px solid #ead9dd; }
</style></head><body><p>أجزخانة · بورد الدفعة</p><h1>${escapeHtml(input.roomTitle)}</h1>${pages}</body></html>`;
}
