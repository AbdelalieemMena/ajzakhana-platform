import React, { useEffect, useRef, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  buildRoomBoardExportHtml,
  createBoardBlock,
  createBoardId,
  emptyExamRows,
  mentionRosterName,
  ROOM_BOARD_KANBAN_COLUMNS,
  ROOM_BOARD_TEMPLATES,
  searchRoomBoardPages,
  sortRoomBoardHeadings,
  sanitizeBoardUrl,
  type RoomBoardBlock,
  type RoomBoardBlockType,
  type RoomBoardComment,
  type RoomBoardExamRow,
  type RoomBoardKanbanCard,
  type RoomBoardKanbanColumn,
  type RoomBoardPageKind,
  type RoomBoardTemplateId,
} from "@shared/roomBoard";
import { pageKindLabels } from "./roomTypes";
import { ALERT_POLL_INTERVAL_MS } from "@shared/alerts";

const blockButtons: Array<[RoomBoardBlockType, string]> = [
  ["heading", "عنوان"],
  ["paragraph", "فقرة"],
  ["bullets", "قائمة"],
  ["tasks", "مهام"],
  ["toggle", "تبديل"],
  ["quote", "اقتباس"],
  ["exam", "للامتحان"],
  ["exam_table", "جدول امتحان"],
  ["kanban", "كانبان"],
  ["link", "رابط"],
  ["divider", "فاصل"],
  ["lecture", "محاضرة"],
];

function printBoard(html: string) {
  const frame = window.open("", "_blank", "noopener,noreferrer,width=900,height=700");
  if (!frame) {
    toast.error("اسمح بالنوافذ المنبثقة لتصدير PDF.");
    return;
  }
  frame.document.write(html);
  frame.document.close();
  frame.focus();
  window.setTimeout(() => frame.print(), 250);
}

export function RoomBoard({ roomId, roomTitle }: { roomId: number; roomTitle: string }) {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const board = trpc.product.rooms.board.useQuery({ roomId });
  const pins = trpc.product.rooms.subjectPins.useQuery({ roomId });
  const history = trpc.product.rooms.history.useQuery({ roomId });
  const presence = trpc.product.rooms.presence.useQuery({ roomId }, { refetchInterval: 10_000 });
  const roster = trpc.product.rooms.roster.useQuery({ roomId });
  // FR-ROM-11. The server refuses every board mutation while a silent
  // session is open; this is only so the room can see why, instead of
  // typing into a page that will not save.
  const silent = trpc.product.rooms.silentMode.useQuery(
    { roomId },
    { refetchInterval: ALERT_POLL_INTERVAL_MS, refetchOnWindowFocus: true }
  );
  const locked = silent.data?.active === true;
  const pages = board.data?.pages ?? [];
  const members = roster.data ?? [];
  const [pageId, setPageId] = useState<number | null>(pages[0]?.id ?? null);
  const [blocks, setBlocks] = useState<RoomBoardBlock[]>(pages[0]?.blocks ?? []);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<RoomBoardPageKind>("lecture");
  const [query, setQuery] = useState("");
  // The ref guards effects inside one commit; the state drives the saved/unsaved label.
  const dirty = useRef(false);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  // Bumped on every local edit, so a save that lands after newer typing does
  // not mark those newer edits as saved.
  const editVersion = useRef(0);
  const loadedPageId = useRef<number | null>(null);
  const setDirty = (value: boolean) => {
    dirty.current = value;
    setHasUnsaved(value);
  };
  const selected = pages.find((page) => page.id === pageId) ?? pages[0];
  const canManage = Boolean(board.data?.canManageTree);
  const hits = searchRoomBoardPages(pages, query);

  const save = trpc.product.rooms.savePage.useMutation({
    onError: (error) => toast.error(error.message),
  });

  useEffect(() => {
    if (!selected) return;
    const switching = loadedPageId.current !== selected.id;
    // A refetch of the same page (window focus, invalidation) must not wipe
    // edits that are unsaved, held by silent mode, or still in flight.
    if (!switching && (dirty.current || save.isPending)) return;
    if (switching && dirty.current && loadedPageId.current !== null && !locked) {
      const version = editVersion.current;
      save.mutate({ roomId, pageId: loadedPageId.current, blocks }, {
        onSuccess: () => { if (editVersion.current === version) setDirty(false); },
      });
    }
    loadedPageId.current = selected.id;
    setPageId(selected.id);
    setBlocks(selected.blocks);
    setDirty(false);
  }, [selected?.id, board.dataUpdatedAt]);
  const addPage = trpc.product.rooms.addPage.useMutation({
    onSuccess: async (data) => {
      setTitle("");
      await utils.product.rooms.board.invalidate({ roomId });
      if (data.id) setPageId(data.id);
    },
    onError: (error) => toast.error(error.message),
  });
  const renamePage = trpc.product.rooms.renamePage.useMutation({
    onSuccess: () => void utils.product.rooms.board.invalidate({ roomId }),
    onError: (error) => toast.error(error.message),
  });
  const deletePage = trpc.product.rooms.deletePage.useMutation({
    onSuccess: () => void utils.product.rooms.board.invalidate({ roomId }),
    onError: (error) => toast.error(error.message),
  });
  const appendSession = trpc.product.rooms.appendSession.useMutation({
    onSuccess: async (data) => {
      setBlocks(data.blocks);
      setDirty(false);
      toast.success("أُلحق المحضر بالبورد");
      await utils.product.rooms.board.invalidate({ roomId });
    },
    onError: (error) => toast.error(error.message),
  });
  const touch = trpc.product.rooms.touchPresence.useMutation();

  useEffect(() => {
    if (!pageId) return;
    touch.mutate({ roomId, pageId });
    const timer = window.setInterval(() => touch.mutate({ roomId, pageId }), 12_000);
    return () => window.clearInterval(timer);
  }, [pageId, roomId]);

  useEffect(() => {
    if (!dirty.current || !pageId) return;
    // Held, not dropped: the edit stays dirty and saves once the board unlocks,
    // rather than firing into a refusal and losing what was typed.
    if (locked) return;
    const timer = window.setTimeout(() => {
      const version = editVersion.current;
      // Clean only once the server has it, and only if nothing was typed since.
      save.mutate({ roomId, pageId, blocks }, {
        onSuccess: () => { if (editVersion.current === version) setDirty(false); },
      });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [blocks, pageId, roomId, locked]);

  const updateBlocks = (next: RoomBoardBlock[]) => {
    editVersion.current += 1;
    setDirty(true);
    setBlocks(next);
  };

  const lastSession = history.data?.[0];
  const viewers = (presence.data ?? []).filter((item) => !item.isSelf);

  return (
    <section className="flex h-full min-h-[32rem] flex-col rounded-[1.6rem] border border-[#371931]/10 bg-white/90 p-4 dark:border-white/10 dark:bg-[#371931]" dir="rtl">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-[#9b7b3d]">بورد الدفعة</p>
          <h2 className="font-display text-2xl text-[#371931] dark:text-[#fff3e5]">محضر يعيش بين الجلسات</h2>
          {selected?.updatedByName ? (
            <p className="mt-1 text-xs text-[#705466]">آخر تحرير: {selected.updatedByName}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#705466]">
          {viewers.length ? viewers.map((viewer) => (
            <span key={viewer.userId} className="inline-flex items-center gap-1 rounded-full bg-[#ead9dd] px-2 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2F6B4F]" />
              {viewer.name}
            </span>
          )) : <span>لا أحد يكتب الآن</span>}
          {save.isPending ? <span>جارٍ الحفظ…</span> : hasUnsaved ? <span>لم يُحفظ بعد</span> : <span>محفوظ</span>}
          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => printBoard(buildRoomBoardExportHtml({
            roomTitle,
            pages,
            names: Object.fromEntries(members.map((member) => [member.id, member.name])),
          }))}>
            تصدير PDF
          </Button>
        </div>
      </div>

      {locked ? (
        <div role="status" className="mb-4 rounded-2xl border border-[#371931]/15 bg-[#371931] px-4 py-3 text-sm text-[#ead9dd]">
          <p className="font-bold">🔇 الغرفة في مود صامت</p>
          <p className="mt-1 text-xs leading-5 text-[#9b7b3d]">
            البورد مقروء فقط الآن. يُفتح للتحرير بعد انتهاء المؤقت وإجابة الجميع.
          </p>
        </div>
      ) : null}

      <label className="relative mb-4 block">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#705466]" />
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث في البورد" aria-label="ابحث في البورد" className="h-9 bg-white pr-10 text-sm dark:bg-white/10" />
      </label>
      {hits.length ? (
        <div className="mb-4 space-y-1 rounded-2xl bg-[#FAF7F8] p-3 text-sm dark:bg-white/5">
          {hits.map((hit) => (
            <button key={`${hit.pageId}-${hit.snippet}`} type="button" onClick={() => { setPageId(hit.pageId); setQuery(""); }} className="block w-full text-right text-[#371931]">
              <strong>{hit.pageTitle}</strong>
              <span className="mt-0.5 block text-xs text-[#705466]">{hit.snippet}</span>
            </button>
          ))}
        </div>
      ) : null}

      <div className="mb-4 flex flex-wrap gap-2">
        {pages.map((page) => (
          <button
            key={page.id}
            type="button"
            onClick={() => setPageId(page.id)}
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${selected?.id === page.id ? "bg-[#371931] text-[#fff3e5]" : "bg-[#ead9dd] text-[#371931]"}`}
          >
            {page.title}
          </button>
        ))}
      </div>

      {canManage ? (
        <div className="mb-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            {ROOM_BOARD_TEMPLATES.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={addPage.isPending}
                onClick={() => addPage.mutate({ roomId, template: item.id as RoomBoardTemplateId, kind: item.kind })}
                className="rounded-full bg-[#ead9dd] px-3 py-1.5 text-[11px] font-bold text-[#371931]"
              >
                قالب: {item.title}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="صفحة جديدة: أسبوع الامتحان" className="h-9 max-w-56 bg-white text-xs dark:bg-white/10" />
            <select value={kind} onChange={(event) => setKind(event.target.value as RoomBoardPageKind)} className="h-9 rounded-md border border-input bg-white px-2 text-xs dark:bg-white/10">
              {Object.entries(pageKindLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <Button size="sm" disabled={!title.trim() || addPage.isPending} onClick={() => addPage.mutate({ roomId, title, kind })} className="h-9 bg-[#5b334f] text-white">
              <Plus className="h-3.5 w-3.5" /> صفحة
            </Button>
            {selected && pages.length > 1 ? (
              <Button size="sm" variant="outline" disabled={deletePage.isPending} onClick={() => deletePage.mutate({ roomId, pageId: selected.id })} className="h-9">
                <Trash2 className="h-3.5 w-3.5" /> حذف الصفحة
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {selected && canManage ? (
        <div className="mb-3 flex gap-2">
          <Input
            defaultValue={selected.title}
            key={selected.id}
            onBlur={(event) => {
              const next = event.target.value.trim();
              if (next && next !== selected.title) renamePage.mutate({ roomId, pageId: selected.id, title: next, kind: selected.kind });
            }}
            className="h-9 bg-white text-sm dark:bg-white/10"
          />
          <select
            defaultValue={selected.kind}
            key={`${selected.id}-kind`}
            onChange={(event) => renamePage.mutate({ roomId, pageId: selected.id, title: selected.title, kind: event.target.value as RoomBoardPageKind })}
            className="h-9 rounded-md border border-input bg-white px-2 text-xs dark:bg-white/10"
          >
            {Object.entries(pageKindLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      ) : null}

      <div className="mb-3 flex flex-wrap gap-2">
        {blockButtons.map(([type, label]) => (
          <button key={type} type="button" onClick={() => updateBlocks([...blocks, createBoardBlock(type)])} className="rounded-full bg-[#F3EEF1] px-3 py-1 text-[11px] font-bold text-[#371931]">
            + {label}
          </button>
        ))}
        {canManage && lastSession && selected ? (
          <Button size="sm" variant="outline" disabled={appendSession.isPending} onClick={() => appendSession.mutate({ roomId, pageId: selected.id, sessionId: lastSession.id })} className="h-8 text-xs">
            إلحق آخر محضر
          </Button>
        ) : null}
        <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => updateBlocks(sortRoomBoardHeadings(blocks))}>
          رتّب العناوين
        </Button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto">
        {blocks.map((block, index) => (
          <article key={block.id} className="rounded-2xl bg-[#FAF7F8] p-3 dark:bg-white/5">
            <div className="mb-2 flex items-center justify-between text-[11px] text-[#705466]">
              <span>{blockButtons.find(([type]) => type === block.type)?.[1] ?? block.type}</span>
              <button type="button" onClick={() => updateBlocks(blocks.filter((item) => item.id !== block.id))} className="text-[#A33B45]">حذف</button>
            </div>
            {block.type === "divider" ? (
              <hr className="border-[#371931]/15" />
            ) : block.type === "tasks" ? (
              <div className="space-y-2">
                <label className="flex items-start gap-2">
                  <input type="checkbox" checked={Boolean(block.done)} onChange={(event) => updateBlocks(blocks.map((item, itemIndex) => itemIndex === index ? { ...item, done: event.target.checked } : item))} className="mt-1" />
                  <textarea value={block.text} onChange={(event) => updateBlocks(blocks.map((item, itemIndex) => itemIndex === index ? { ...item, text: event.target.value } : item))} className="min-h-12 w-full resize-none bg-transparent text-sm outline-none" placeholder="مهمة للدفعة" />
                </label>
                <AssigneeSelect members={members} value={block.assigneeId ?? null} onChange={(assigneeId) => updateBlocks(blocks.map((item, itemIndex) => itemIndex === index ? { ...item, assigneeId } : item))} />
              </div>
            ) : block.type === "exam_table" ? (
              <ExamTable
                rows={block.rows?.length ? block.rows : emptyExamRows()}
                members={members}
                onChange={(rows) => updateBlocks(blocks.map((item, itemIndex) => itemIndex === index ? { ...item, rows } : item))}
              />
            ) : block.type === "toggle" ? (
              <div className="space-y-2">
                <input value={block.text} onChange={(event) => updateBlocks(blocks.map((item, itemIndex) => itemIndex === index ? { ...item, text: event.target.value } : item))} className="w-full bg-transparent font-bold outline-none" placeholder="المصطلح" />
                <textarea value={block.detail} onChange={(event) => updateBlocks(blocks.map((item, itemIndex) => itemIndex === index ? { ...item, detail: event.target.value } : item))} className="min-h-16 w-full resize-none bg-transparent text-sm outline-none" placeholder="التعريف يظهر عند الحاجة" />
              </div>
            ) : block.type === "kanban" ? (
              <KanbanBoard
                cards={block.cards ?? []}
                members={members}
                onChange={(cards) => updateBlocks(blocks.map((item, itemIndex) => itemIndex === index ? { ...item, cards } : item))}
              />
            ) : block.type === "link" ? (
              <LinkFields
                title={block.text}
                url={block.detail ?? ""}
                onChange={(text, detail) => updateBlocks(blocks.map((item, itemIndex) => itemIndex === index ? { ...item, text, detail } : item))}
              />
            ) : block.type === "lecture" ? (
              <select
                value={block.lectureId ?? ""}
                onChange={(event) => {
                  const lectureId = Number(event.target.value) || null;
                  const pin = pins.data?.find((item) => item.id === lectureId);
                  updateBlocks(blocks.map((item, itemIndex) => itemIndex === index ? { ...item, lectureId, text: pin?.title ?? "" } : item));
                }}
                className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm dark:bg-white/10"
              >
                <option value="">ثبّت محاضرة من المادة</option>
                {pins.data?.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            ) : (
              <textarea
                value={block.text}
                onChange={(event) => updateBlocks(blocks.map((item, itemIndex) => itemIndex === index ? { ...item, text: event.target.value } : item))}
                className={`min-h-16 w-full resize-none bg-transparent outline-none ${block.type === "heading" ? "font-display text-xl" : "text-sm"} ${block.type === "exam" ? "font-bold text-[#9b7b3d]" : ""} ${block.type === "quote" ? "border-r-2 border-[#9b7b3d] pr-3 italic" : ""}`}
                placeholder={block.type === "exam" ? "مهم للامتحان" : "اكتب هنا"}
              />
            )}
            <QuietComments
              comments={block.comments ?? []}
              members={members}
              authorId={user?.id ?? 0}
              onChange={(comments) => updateBlocks(blocks.map((item, itemIndex) => itemIndex === index ? { ...item, comments } : item))}
            />
          </article>
        ))}
      </div>
    </section>
  );
}

function AssigneeSelect({
  members,
  value,
  onChange,
}: {
  members: Array<{ id: number; name: string }>;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <select value={value ?? ""} onChange={(event) => onChange(Number(event.target.value) || null)} aria-label="تعيين رفيق" className="h-9 rounded-md border border-input bg-white px-2 text-xs dark:bg-white/10">
      <option value="">بدون تعيين</option>
      {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
    </select>
  );
}

function ExamTable({
  rows,
  members,
  onChange,
}: {
  rows: RoomBoardExamRow[];
  members: Array<{ id: number; name: string }>;
  onChange: (rows: RoomBoardExamRow[]) => void;
}) {
  const updateRow = (index: number, patch: Partial<RoomBoardExamRow>) => {
    onChange(rows.map((row, rowIndex) => rowIndex === index ? { ...row, ...patch } : row));
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] text-right text-xs">
        <thead>
          <tr className="text-[#705466]">
            <th className="pb-2 font-bold">المادة</th>
            <th className="pb-2 font-bold">التاريخ</th>
            <th className="pb-2 font-bold">من يلخّص</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id}>
              <td className="pb-2 pl-2"><Input value={row.subject} onChange={(event) => updateRow(index, { subject: event.target.value })} className="h-8 bg-white text-xs" placeholder="المادة" /></td>
              <td className="pb-2 pl-2"><Input type="date" value={row.date} onChange={(event) => updateRow(index, { date: event.target.value })} className="h-8 bg-white text-xs" /></td>
              <td className="pb-2"><AssigneeSelect members={members} value={row.assigneeId} onChange={(assigneeId) => updateRow(index, { assigneeId })} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length < 12 ? (
        <button type="button" onClick={() => onChange([...rows, ...emptyExamRows(1)])} className="mt-1 text-[11px] font-bold text-[#371931]">+ صف</button>
      ) : null}
    </div>
  );
}

function KanbanBoard({
  cards,
  members,
  onChange,
}: {
  cards: RoomBoardKanbanCard[];
  members: Array<{ id: number; name: string }>;
  onChange: (cards: RoomBoardKanbanCard[]) => void;
}) {
  const updateCard = (id: string, patch: Partial<RoomBoardKanbanCard>) => {
    onChange(cards.map((card) => card.id === id ? { ...card, ...patch } : card));
  };
  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-3">
        {ROOM_BOARD_KANBAN_COLUMNS.map((column) => (
          <div key={column.id} className="rounded-xl bg-white/80 p-2 dark:bg-white/5">
            <p className="mb-2 text-[11px] font-bold text-[#9b7b3d]">{column.label}</p>
            <div className="space-y-2">
              {cards.filter((card) => card.column === column.id).map((card) => (
                <div key={card.id} className="space-y-1 rounded-lg border border-[#371931]/10 p-2">
                  <input
                    value={card.text}
                    onChange={(event) => updateCard(card.id, { text: event.target.value.slice(0, 180) })}
                    className="w-full bg-transparent text-sm outline-none"
                    placeholder="بطاقة"
                    aria-label="نص بطاقة كانبان"
                  />
                  <div className="flex flex-wrap items-center gap-1">
                    <select
                      value={card.column}
                      onChange={(event) => updateCard(card.id, { column: event.target.value as RoomBoardKanbanColumn })}
                      aria-label="نقل البطاقة"
                      className="h-8 rounded-md border border-input bg-white px-1 text-[11px] dark:bg-white/10"
                    >
                      {ROOM_BOARD_KANBAN_COLUMNS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                    </select>
                    <AssigneeSelect members={members} value={card.assigneeId} onChange={(assigneeId) => updateCard(card.id, { assigneeId })} />
                    <button type="button" onClick={() => onChange(cards.filter((item) => item.id !== card.id))} className="text-[11px] text-[#A33B45]">حذف</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {cards.length < 24 ? (
        <button
          type="button"
          onClick={() => onChange([...cards, { id: createBoardId(), text: "", column: "todo", assigneeId: null }])}
          className="text-[11px] font-bold text-[#371931]"
        >
          + بطاقة
        </button>
      ) : null}
    </div>
  );
}

function LinkFields({
  title,
  url,
  onChange,
}: {
  title: string;
  url: string;
  onChange: (title: string, url: string) => void;
}) {
  const safe = sanitizeBoardUrl(url);
  return (
    <div className="space-y-2">
      <input
        value={title}
        onChange={(event) => onChange(event.target.value, url)}
        className="w-full bg-transparent font-bold outline-none"
        placeholder="عنوان الرابط"
        aria-label="عنوان الرابط"
      />
      <input
        value={url}
        dir="ltr"
        onChange={(event) => onChange(title, event.target.value)}
        className="w-full bg-transparent text-sm outline-none"
        placeholder="https://"
        aria-label="رابط الملف"
      />
      {url.trim() && !safe ? (
        <p className="text-[11px] text-[#A33B45]">رابط http أو https فقط، بلا رفع ملفات.</p>
      ) : safe ? (
        <a href={safe} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-[#5b334f] underline">فتح الرابط</a>
      ) : null}
    </div>
  );
}

function QuietComments({
  comments,
  members,
  authorId,
  onChange,
}: {
  comments: RoomBoardComment[];
  members: Array<{ id: number; name: string }>;
  authorId: number;
  onChange: (comments: RoomBoardComment[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const names = Object.fromEntries(members.map((member) => [member.id, member.name]));
  const addComment = () => {
    const text = draft.trim().slice(0, 280);
    if (!text || !authorId || comments.length >= 8) return;
    onChange([...comments, { id: createBoardId(), authorId, text, at: new Date().toISOString() }]);
    setDraft("");
  };
  return (
    <div className="mt-3 space-y-2 border-t border-[#371931]/10 pt-2">
      <p className="text-[11px] font-bold text-[#705466]">تعليق</p>
      {comments.map((comment) => (
        <p key={comment.id} className="text-xs text-[#371931] dark:text-[#fff3e5]">
          <strong>{names[comment.authorId] ?? "رفيق"}</strong>
          <span className="mx-1 text-[#705466]">·</span>
          {comment.text}
        </p>
      ))}
      {comments.length < 8 ? (
        <div className="space-y-2">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value.slice(0, 280))}
            className="min-h-10 w-full resize-none bg-transparent text-xs outline-none"
            placeholder="ملاحظة قصيرة للدفعة، ليست دردشة"
            aria-label="تعليق"
          />
          <div className="flex flex-wrap items-center gap-2">
            <select
              value=""
              onChange={(event) => {
                const name = members.find((member) => String(member.id) === event.target.value)?.name;
                if (name) setDraft((current) => mentionRosterName(current, name));
              }}
              aria-label="أشر إلى رفيق"
              className="h-8 rounded-md border border-input bg-white px-2 text-[11px] dark:bg-white/10"
            >
              <option value="">@ رفيق</option>
              {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
            </select>
            <button type="button" onClick={addComment} disabled={!draft.trim() || !authorId} className="text-[11px] font-bold text-[#371931]">
              أضف تعليق
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
