// Feature 1: flashcards with SM-2 spaced repetition.
//
// The session holds its own queue rather than refetching after every answer:
// the server returns the next due card with the review result, so a review is
// one round trip and the card in front of you never flickers.
import React, { useState } from "react";
import { BookOpen, Check, Copy, Layers, Link2Off, Plus, RotateCcw, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";
import { MascotEmptyState } from "@/components/MascotEmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IconTile, SectionGroup, StatusPill, Surface } from "@/components/ui/surface";
import { trpc } from "@/lib/trpc";
import { describeInterval, SM2_QUALITY_LABELS } from "@shared/sm2";

type DueCard = { id: number; front: string; back: string };

export default function Flashcards() {
  const utils = trpc.useUtils();
  const decks = trpc.product.flashcards.listDecks.useQuery();
  const [openDeckId, setOpenDeckId] = useState<number | null>(null);

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const createDeck = trpc.product.flashcards.createDeck.useMutation({
    onSuccess: () => {
      setTitle("");
      setSubject("");
      toast.success("أُنشئت المجموعة");
      void utils.product.flashcards.listDecks.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const deleteDeck = trpc.product.flashcards.deleteDeck.useMutation({
    onSuccess: () => {
      setOpenDeckId(null);
      toast.success("حُذفت المجموعة");
      void utils.product.flashcards.listDecks.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const setShare = trpc.product.flashcards.setShare.useMutation({
    onSuccess: async (res, vars) => {
      void utils.product.flashcards.listDecks.invalidate();
      if (vars.enabled && res.shareToken) {
        const url = `${window.location.origin}/share/deck/${res.shareToken}`;
        try {
          await navigator.clipboard.writeText(url);
          toast.success("اتعمل لينك المشاركة واتنسخ — ابعته لجروب دفعتك!");
        } catch {
          toast.success("اتعمل لينك المشاركة! انسخه من الزرار.");
        }
      } else {
        toast.success("اتلغى رابط مشاركة المجموعة.");
      }
    },
    onError: (error) => toast.error(error.message),
  });
  const copyShareUrl = async (token: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/share/deck/${token}`);
      toast.success("اتنسخ رابط الحزمة — جاهز تشاركه مع دفعتك!");
    } catch {
      toast.error("تعذر نسخ الرابط تلقائيًا.");
    }
  };

  return (
    <DashboardLayout>
      <main dir="rtl" className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <header>
          <p className="section-kicker text-sm font-bold text-[#9b7b3d]">مراجعة ذكية</p>
          <h1 className="mt-1 font-display text-4xl text-[#371931] dark:text-[#fff3e5]">البطاقات</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-[#705466] dark:text-[#ead9dd]">
            البطاقة بترجعلك في اليوم اللي هتبدأ تنساها فيه، مش كل يوم. كل ما تفتكرها أسهل، كل ما بعدت.
          </p>
        </header>

        {openDeckId === null ? (
          <>
            <Surface>
              <div className="flex items-start gap-3">
                <IconTile tone="teal"><Plus className="h-5 w-5" /></IconTile>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">مجموعة جديدة</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="اسم المجموعة: مصطلحات الأدوية" aria-label="اسم المجموعة" />
                    <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="المادة (اختياري)" aria-label="المادة" />
                    <Button
                      disabled={!title.trim() || createDeck.isPending}
                      onClick={() => createDeck.mutate({ title, subject: subject || null })}
                      className="bg-[#371931] text-[#fff3e5] hover:bg-[#5b334f]"
                    >
                      {createDeck.isPending ? "جارٍ…" : "إنشاء"}
                    </Button>
                  </div>
                </div>
              </div>
            </Surface>

            <SectionGroup label="مجموعاتك" title="ذاكِر اللي استحق">
              {decks.isLoading ? (
                <Surface><p className="text-sm text-[#705466]">جارٍ التحميل…</p></Surface>
              ) : decks.isError ? (
                <Surface>
                  <p role="alert" className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">تعذر تحميل مجموعاتك.</p>
                  <button type="button" onClick={() => void decks.refetch()} className="mt-3 rounded-full border border-current px-4 py-2 text-sm font-bold text-[#705466] dark:text-[#ead9dd]">إعادة المحاولة</button>
                </Surface>
              ) : !decks.data?.length ? (
                <MascotEmptyState
                  title="مفيش مجموعات بطاقات بعد"
                  description="اعمل أول حزمة لمادة أو كورس وضيف بطاقات سؤال وجواب — وتقدر تشاركها مع دفعتك بلينك واحد!"
                />
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {decks.data.map((deck) => (
                    <Surface key={deck.id} className="flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-lg font-bold text-[#371931] dark:text-[#fff3e5]">{deck.title}</h3>
                          {deck.subject ? (
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#705466] dark:text-[#ead9dd]">
                              <BookOpen className="h-3.5 w-3.5" />{deck.subject}
                            </p>
                          ) : null}
                        </div>
                        <IconTile tone="plum" size="sm"><Layers className="h-4 w-4" /></IconTile>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill tone="neutral">{deck.cardCount} بطاقة</StatusPill>
                        {deck.dueCount > 0 ? (
                          <StatusPill tone="teal">{deck.dueCount} مستحقة اليوم</StatusPill>
                        ) : (
                          <StatusPill tone="success">مفيش مستحق</StatusPill>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => setOpenDeckId(deck.id)} className="flex-1 bg-[#371931] text-[#fff3e5] hover:bg-[#5b334f]">
                          افتح
                        </Button>
                        {deck.shareToken ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              title="نسخ رابط المشاركة"
                              aria-label={`نسخ رابط ${deck.title}`}
                              onClick={() => void copyShareUrl(deck.shareToken!)}
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              title="إيقاف المشاركة"
                              aria-label={`إيقاف مشاركة ${deck.title}`}
                              disabled={setShare.isPending}
                              onClick={() => setShare.mutate({ deckId: deck.id, enabled: false })}
                            >
                              <Link2Off className="h-4 w-4" />
                            </Button>
                          </>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            title="مشاركة مع الدفعة"
                            aria-label={`مشاركة ${deck.title}`}
                            disabled={setShare.isPending}
                            onClick={() => setShare.mutate({ deckId: deck.id, enabled: true })}
                          >
                            <Share2 className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`حذف ${deck.title}`}
                          disabled={deleteDeck.isPending}
                          onClick={() => deleteDeck.mutate({ deckId: deck.id })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </Surface>
                  ))}
                </div>
              )}
            </SectionGroup>
          </>
        ) : (
          <DeckView deckId={openDeckId} onBack={() => setOpenDeckId(null)} />
        )}
      </main>
    </DashboardLayout>
  );
}

function DeckView({ deckId, onBack }: { deckId: number; onBack: () => void }) {
  const utils = trpc.useUtils();
  const due = trpc.product.flashcards.getDueCards.useQuery({ deckId });
  const cards = trpc.product.flashcards.listCards.useQuery({ deckId });

  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const addCard = trpc.product.flashcards.createCard.useMutation({
    onSuccess: () => {
      setFront("");
      setBack("");
      toast.success("أُضيفت البطاقة");
      void utils.product.flashcards.listCards.invalidate({ deckId });
      void utils.product.flashcards.getDueCards.invalidate({ deckId });
      void utils.product.flashcards.listDecks.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const [session, setSession] = useState<DueCard[] | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviewed, setReviewed] = useState(0);

  const review = trpc.product.flashcards.reviewCard.useMutation({
    onSuccess: (result) => {
      setReviewed((n) => n + 1);
      setFlipped(false);
      setIndex((i) => i + 1);
      toast.success(`تمام — ترجعلك ${describeInterval(result?.interval ?? 1)}`);
      void utils.product.flashcards.listDecks.invalidate();
      void utils.product.flashcards.getDueCards.invalidate({ deckId });
    },
    onError: (error) => toast.error(error.message),
  });

  const queue = session ?? [];
  const current = queue[index];
  const total = queue.length;
  const done = session !== null && index >= total;

  return (
    <div className="space-y-5">
      <button type="button" onClick={onBack} className="text-sm font-bold text-[#705466] dark:text-[#ead9dd]">
        ← كل المجموعات
      </button>

      {session === null ? (
        <>
          <Surface>
            <p className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">بطاقة جديدة</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <Input value={front} onChange={(e) => setFront(e.target.value)} placeholder="الوجه: السؤال" aria-label="وجه البطاقة" />
              <Input value={back} onChange={(e) => setBack(e.target.value)} placeholder="الظهر: الإجابة" aria-label="ظهر البطاقة" />
              <Button
                disabled={!front.trim() || !back.trim() || addCard.isPending}
                onClick={() => addCard.mutate({ deckId, front, back })}
                className="bg-[#371931] text-[#fff3e5] hover:bg-[#5b334f]"
              >
                إضافة
              </Button>
            </div>
          </Surface>

          <Surface className="text-center">
            <p className="text-sm text-[#705466] dark:text-[#ead9dd]">
              {due.isLoading ? "جارٍ الحساب…" : `${due.data?.length ?? 0} بطاقة مستحقة الآن · ${cards.data?.length ?? 0} في المجموعة`}
            </p>
            <Button
              disabled={!due.data?.length}
              onClick={() => { setSession(due.data ?? []); setIndex(0); setReviewed(0); setFlipped(false); }}
              className="mt-3 bg-ajzakhana-teal text-white hover:bg-ajzakhana-teal-dark disabled:opacity-50"
            >
              {due.data?.length ? "ابدأ المراجعة" : "مفيش مستحق دلوقتي"}
            </Button>
          </Surface>
        </>
      ) : done ? (
        <Surface className="py-10 text-center">
          <p className="text-4xl" aria-hidden="true">🎉</p>
          <h2 className="mt-3 font-display text-2xl text-[#371931] dark:text-[#fff3e5]">خلّصت الجلسة!</h2>
          <p className="mt-2 text-sm text-[#705466] dark:text-[#ead9dd]">راجعت {reviewed} بطاقة.</p>
          <Button onClick={() => setSession(null)} className="mt-4 bg-[#371931] text-[#fff3e5] hover:bg-[#5b334f]">
            رجوع للمجموعة
          </Button>
        </Surface>
      ) : (
        <>
          <div className="h-2 overflow-hidden rounded-full bg-[#371931]/10 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-ajzakhana-teal transition-all duration-300 dark:bg-ajzakhana-teal-dark"
              style={{ width: `${total ? (index / total) * 100 : 0}%` }}
            />
          </div>
          <p className="text-center text-xs text-[#705466] dark:text-[#ead9dd]">
            {index + 1} من {total}
          </p>

          {/* The flip is a real 3D rotation with both faces mounted, so the
              answer is never briefly visible behind the question. */}
          <div className="flashcard-scene mx-auto w-full max-w-xl">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className={`flashcard ${flipped ? "is-flipped" : ""}`}
              aria-label={flipped ? "اقلب للسؤال" : "اقلب للإجابة"}
            >
              <span className="flashcard-face flashcard-front">{current?.front}</span>
              <span className="flashcard-face flashcard-back">{current?.back}</span>
            </button>
          </div>

          {!flipped ? (
            <p className="text-center text-sm text-[#705466] dark:text-[#ead9dd]">
              فكّر في الإجابة، وبعدين اضغط البطاقة.
            </p>
          ) : (
            <div>
              <p className="mb-2 text-center text-sm font-bold text-[#371931] dark:text-[#fff3e5]">
                افتكرتها إزاي؟
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {[0, 1, 2, 3, 4, 5].map((quality) => (
                  <Button
                    key={quality}
                    size="sm"
                    variant={quality >= 3 ? "default" : "outline"}
                    disabled={review.isPending || !current}
                    onClick={() => current && review.mutate({ cardId: current.id, quality })}
                    className={quality >= 3 ? "bg-ajzakhana-teal text-white hover:bg-ajzakhana-teal-dark" : ""}
                  >
                    <span className="flex flex-col items-center leading-tight">
                      <span className="font-bold">{quality}</span>
                      <span className="text-[10px]">{SM2_QUALITY_LABELS[quality]}</span>
                    </span>
                  </Button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setFlipped(false)}
                className="mx-auto mt-3 flex items-center gap-1 text-xs text-[#705466] dark:text-[#ead9dd]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> ارجع للسؤال
              </button>
            </div>
          )}
        </>
      )}

      {session === null && cards.data?.length ? (
        <SectionGroup label="كل البطاقات">
          <Surface>
            <ul className="divide-y divide-[#371931]/8 dark:divide-white/10">
              {cards.data.map((card) => (
                <li key={card.id} className="flex items-start justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate text-[#371931] dark:text-[#fff3e5]">{card.front}</span>
                  <span className="flex shrink-0 items-center gap-1 text-xs text-[#705466] dark:text-[#ead9dd]">
                    <Check className="h-3 w-3" />{card.repetitions} مراجعة
                  </span>
                </li>
              ))}
            </ul>
          </Surface>
        </SectionGroup>
      ) : null}
    </div>
  );
}
