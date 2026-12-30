// Distraction Pad ("ركن التشتّت") and 10-second Post-Session Reflection +
// One-click Flashcard capture shown right inside FocusTimer.
import React, { useEffect, useState } from "react";
import { Check, Coffee, Layers, NotebookPen, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  DISTRACTION_PAD_KEY,
  FOCUS_STORE_EVENT,
  appendDailyFocusReflection,
  pickBreakTip,
  readDistractionPad,
  writeDistractionPad,
  type DistractionItem,
  type FocusQuality,
} from "@/lib/persistentFocusStore";

export function DistractionPad() {
  const [items, setItems] = useState<DistractionItem[]>(() => readDistractionPad());
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    const sync = (event?: Event) => {
      if (event && event.type === FOCUS_STORE_EVENT) {
        const key = (event as CustomEvent<{ key?: string }>).detail?.key;
        if (key && key !== DISTRACTION_PAD_KEY) return;
      }
      setItems(readDistractionPad());
    };
    window.addEventListener(FOCUS_STORE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(FOCUS_STORE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const openCount = items.filter((item) => !item.done).length;

  const add = () => {
    const text = draft.trim();
    if (!text) return;
    const next: DistractionItem[] = [
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text, done: false, createdAt: Date.now() },
      ...items,
    ];
    setItems(next);
    writeDistractionPad(next);
    setDraft("");
    toast.success("اتركنت لـ بعد الجلسة — كمّل تركيزك");
  };

  const toggle = (id: string) => {
    const next = items.map((item) => (item.id === id ? { ...item, done: !item.done } : item));
    setItems(next);
    writeDistractionPad(next);
  };

  const remove = (id: string) => {
    const next = items.filter((item) => item.id !== id);
    setItems(next);
    writeDistractionPad(next);
  };

  const clearDone = () => {
    const next = items.filter((item) => !item.done);
    setItems(next);
    writeDistractionPad(next);
  };

  return (
    <div className="mt-3 border-t border-white/10 pt-3" dir="rtl">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 text-[11px] font-bold text-[#ead9dd] transition hover:text-white"
      >
        <span className="inline-flex items-center gap-1.5">
          <NotebookPen className="h-3.5 w-3.5 text-[#d4af5a]" />
          ركن التشتّت
          {openCount > 0 ? (
            <span className="rounded-full bg-[#d4af5a] px-1.5 py-0.5 text-[10px] font-bold text-[#241021]">
              {openCount}
            </span>
          ) : null}
        </span>
        <span className="text-[10px] opacity-80">{open ? "إخفاء" : "ارمي أي فكرة وكمّل"}</span>
      </button>

      {open ? (
        <div className="mt-2.5 space-y-2 rounded-2xl bg-black/20 p-2.5">
          <div className="flex items-center gap-1.5">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  add();
                }
              }}
              placeholder="مثال: أكلم أحمد، أراجع صفحة 42…"
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-[#fff3e5] outline-none placeholder:text-[#ead9dd]/60 focus:border-[#d4af5a]"
            />
            <button
              type="button"
              onClick={add}
              aria-label="إضافة إلى ركن التشتّت"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#d4af5a] text-[#241021] transition hover:bg-[#e5c477]"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {items.length > 0 ? (
            <ul className="max-h-36 space-y-1.5 overflow-y-auto pr-0.5">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-2.5 py-1.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => toggle(item.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-right"
                  >
                    <span
                      className={`grid h-4 w-4 shrink-0 place-items-center rounded border ${
                        item.done
                          ? "border-[#4e7a74] bg-[#4e7a74] text-white"
                          : "border-white/30"
                      }`}
                    >
                      {item.done ? <Check className="h-2.5 w-2.5" /> : null}
                    </span>
                    <span className={`truncate ${item.done ? "line-through opacity-55" : "text-[#fff3e5]"}`}>
                      {item.text}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item.id)}
                    aria-label="حذف الفكرة"
                    className="text-[#ead9dd]/60 transition hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-center text-[10px] text-[#ead9dd]/70">
              أي حاجة تيجي في بالك وأنت بتذاكر اكتبها هنا بدل ما تمسك الموبايل.
            </p>
          )}

          {items.some((item) => item.done) ? (
            <button
              type="button"
              onClick={clearDone}
              className="w-full text-center text-[10px] font-bold text-[#d4af5a] hover:underline"
            >
              مسح الأفكار المنتهية
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

const QUALITY_OPTIONS: ReadonlyArray<{ id: FocusQuality; emoji: string; label: string }> = [
  { id: "great", emoji: "🔥", label: "ممتاز" },
  { id: "ok", emoji: "🟡", label: "نص نص" },
  { id: "distracted", emoji: "😵", label: "تشتّت" },
];

export function SessionReflectionCard({
  focusMinutes,
  breakMinutes,
  subjectName,
  onStartBreak,
  onDismiss,
}: {
  focusMinutes: number;
  breakMinutes: number;
  subjectName?: string;
  onStartBreak: () => void;
  onDismiss: () => void;
}) {
  const { user } = useAuth();
  const [quality, setQuality] = useState<FocusQuality>("great");
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [showCardForm, setShowCardForm] = useState(false);
  const [selectedDeckId, setSelectedDeckId] = useState<string>("");
  const [savedReflection, setSavedReflection] = useState(false);
  const [cardSaved, setCardSaved] = useState(false);

  const decksQuery = trpc.product.flashcards.listDecks.useQuery(undefined, {
    enabled: Boolean(user && showCardForm),
    staleTime: 60_000,
  });
  const createDeck = trpc.product.flashcards.createDeck.useMutation();
  const createCard = trpc.product.flashcards.createCard.useMutation();

  useEffect(() => {
    if (!selectedDeckId && decksQuery.data?.length) {
      setSelectedDeckId(String(decksQuery.data[0].id));
    }
  }, [decksQuery.data, selectedDeckId]);

  const tip = pickBreakTip(focusMinutes + new Date().getMinutes());

  const saveReflection = () => {
    appendDailyFocusReflection({
      minutes: focusMinutes,
      quality,
      note: front.trim() || undefined,
    });
    setSavedReflection(true);
    toast.success("اتسجّل تقييم الجلسة — عاش يا بطل!");
  };

  const saveAsFlashcard = async () => {
    const q = front.trim();
    const a = back.trim() || "راجعها في المحاضرة أو الملخص.";
    if (!q) {
      toast.error("اكتب السؤال أو الفكرة الأول.");
      return;
    }
    try {
      let deckId = Number(selectedDeckId);
      if (!Number.isInteger(deckId) || deckId <= 0) {
        const created = await createDeck.mutateAsync({
          title: subjectName?.trim() || "مراجعة سريعة من جلسات التركيز",
          subject: subjectName?.trim() || null,
        });
        if (!created.id) {
          toast.error("تعذر إنشاء حزمة البطاقات الآن.");
          return;
        }
        deckId = created.id;
        setSelectedDeckId(String(deckId));
        void decksQuery.refetch();
      }
      await createCard.mutateAsync({ deckId, front: q, back: a });
      setCardSaved(true);
      toast.success("اتحوّلت لبطاقة مراجعة بنجاح!");
    } catch {
      toast.error("تعذر حفظ البطاقة الآن. حاول مرة أخرى.");
    }
  };

  const busy = createDeck.isPending || createCard.isPending;

  return (
    <div
      dir="rtl"
      className="mt-3 space-y-3 rounded-2xl border border-[#d4af5a]/35 bg-[#fff3e5]/10 p-3.5 text-[#fff3e5]"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#d4af5a]">
            <Sparkles className="h-3.5 w-3.5" />
            ملخص سريع (10 ثوانٍ)
          </p>
          <p className="mt-1 text-[11px] leading-5 text-[#ead9dd]">{tip}</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="text-[10px] font-bold text-[#ead9dd]/75 hover:text-white"
        >
          تخطّي
        </button>
      </div>

      <div className="flex gap-1.5">
        {QUALITY_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setQuality(opt.id)}
            className={`flex-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition ${
              quality === opt.id
                ? "border-[#d4af5a] bg-[#d4af5a] text-[#241021]"
                : "border-white/15 bg-white/5 text-[#ead9dd] hover:bg-white/15"
            }`}
          >
            <span className="ml-1">{opt.emoji}</span>
            {opt.label}
          </button>
        ))}
      </div>

      <input
        value={front}
        onChange={(event) => setFront(event.target.value)}
        placeholder="أهم فكرة أو سؤال واقف معاك؟"
        className="w-full rounded-xl border border-white/15 bg-black/20 px-3 py-2 text-xs text-[#fff3e5] outline-none placeholder:text-[#ead9dd]/60 focus:border-[#d4af5a]"
      />

      {user && !cardSaved ? (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setShowCardForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#d4af5a] hover:underline"
          >
            <Layers className="h-3.5 w-3.5" />
            {showCardForm ? "إخفاء خيار البطاقة" : "حوّلها لبطاقة مراجعة (Flashcard)"}
          </button>

          {showCardForm ? (
            <div className="space-y-2 rounded-xl bg-black/20 p-2.5">
              <input
                value={back}
                onChange={(event) => setBack(event.target.value)}
                placeholder="الإجابة أو الملخص (اختياري)"
                className="w-full rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs text-[#fff3e5] outline-none placeholder:text-[#ead9dd]/60 focus:border-[#d4af5a]"
              />
              {decksQuery.data?.length ? (
                <select
                  value={selectedDeckId}
                  onChange={(event) => setSelectedDeckId(event.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#2a1525] px-2.5 py-1.5 text-xs text-[#fff3e5] outline-none"
                >
                  {decksQuery.data.map((deck) => (
                    <option key={deck.id} value={deck.id}>
                      {deck.title}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-[10px] text-[#ead9dd]/75">
                  سيتم إنشاء حزمة «{subjectName || "مراجعة سريعة من جلسات التركيز"}» تلقائيًا.
                </p>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => void saveAsFlashcard()}
                className="w-full rounded-lg bg-[#fff3e5] px-3 py-1.5 text-xs font-bold text-[#371931] transition hover:bg-[#ead9dd] disabled:opacity-50"
              >
                {busy ? "جارٍ الحفظ…" : "حفظ كبطاقة مراجعة"}
              </button>
            </div>
          ) : null}
        </div>
      ) : cardSaved ? (
        <p className="text-[11px] font-bold text-[#9be0c8]">✓ تم حفظ الفكرة كبطاقة في حزمتك</p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            if (!savedReflection) saveReflection();
            onStartBreak();
          }}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#4e7a74] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#5c8d86]"
        >
          <Coffee className="h-3.5 w-3.5" />
          ابدأ استراحة {breakMinutes} د
        </button>
        {!savedReflection ? (
          <button
            type="button"
            onClick={saveReflection}
            className="rounded-full border border-white/25 px-3 py-2 text-xs font-bold text-[#fff3e5] transition hover:bg-white/10"
          >
            حفظ التقييم
          </button>
        ) : null}
      </div>
    </div>
  );
}
