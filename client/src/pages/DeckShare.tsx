// Public preview & one-click import page for a shared flashcard deck.
import React from "react";
import { BookOpen, Download, Home, Layers, LockKeyhole, Sparkles } from "lucide-react";
import { Link, useLocation, useRoute } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { brandMascot } from "@/lib/brandAssets";
import { startLogin } from "@/const";

export default function DeckShare() {
  const [, params] = useRoute("/share/deck/:shareToken");
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const shareToken = params?.shareToken ?? "";
  const deck = trpc.product.flashcards.shared.useQuery(
    { shareToken },
    { enabled: shareToken.length >= 16 }
  );
  const importDeck = trpc.product.flashcards.importShared.useMutation({
    onSuccess: (res) => {
      toast.success(`اتضافت ${res.cardCount} بطاقة لحسابك! جاهزة للمراجعة.`);
      setLocation("/flashcards");
    },
    onError: (err) => toast.error(err.message || "تعذر استيراد المجموعة الآن."),
  });

  const data = deck.data;

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#fff3e5] px-4 py-10 text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5]"
    >
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-[#371931]/12 bg-white/80 px-4 py-2 text-sm font-bold text-[#371931] shadow-sm transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"
          >
            <Home className="h-4 w-4" />
            الرئيسية
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9b7b3d]">
            <Sparkles className="h-3.5 w-3.5" />
            حزمة بطاقات من أجزخانة
          </span>
        </div>

        {deck.isLoading ? (
          <div className="rounded-[2rem] bg-white/85 p-10 text-center shadow-lg dark:bg-[#2a1525]">
            <Layers className="mx-auto h-8 w-8 animate-pulse text-[#9b7b3d]" />
            <p className="mt-4 text-sm text-[#705466] dark:text-[#ead9dd]">جارٍ فتح الحزمة…</p>
          </div>
        ) : !data ? (
          <div className="rounded-[2rem] bg-white/85 p-10 text-center shadow-lg dark:bg-[#2a1525]">
            <LockKeyhole className="mx-auto h-9 w-9 text-[#705466] dark:text-[#d4af5a]" />
            <h1 className="mt-4 font-display text-2xl">هذا الرابط غير متاح</h1>
            <p className="mt-2 text-sm leading-7 text-[#705466] dark:text-[#ead9dd]">
              قد يكون صاحب المجموعة ألغى رابط المشاركة أو تم حذف الحزمة.
            </p>
          </div>
        ) : (
          <>
            <header className="overflow-hidden rounded-[2.2rem] bg-[#371931] p-6 text-[#fff3e5] shadow-[0_22px_60px_rgba(55,25,49,.22)] sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#d4af5a]">
                    شاركها {data.authorName} مع دفعته
                  </p>
                  <h1 className="mt-2 font-display text-3xl leading-snug sm:text-4xl">
                    {data.title}
                  </h1>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#ead9dd]">
                    {data.subject ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1">
                        <BookOpen className="h-3.5 w-3.5 text-[#d4af5a]" />
                        {data.subject}
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1">
                      <Layers className="h-3.5 w-3.5 text-[#d4af5a]" />
                      {data.cardCount} بطاقة
                    </span>
                  </div>
                </div>
                <picture className="hidden shrink-0 sm:block">
                  <source srcSet={brandMascot.webp} type="image/webp" />
                  <img
                    src={brandMascot.png}
                    alt="رفيق أجزخانة"
                    className="tour-mascot-float h-24 w-24 object-contain"
                  />
                </picture>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                {user ? (
                  <Button
                    disabled={importDeck.isPending}
                    onClick={() => importDeck.mutate({ shareToken })}
                    className="rounded-full bg-[#d4af5a] px-6 py-2.5 text-sm font-bold text-[#241021] hover:bg-[#e5c77c]"
                  >
                    <Download className="ml-2 h-4 w-4" />
                    {importDeck.isPending ? "جارٍ الاستيراد…" : "أضف الحزمة لحسابي"}
                  </Button>
                ) : (
                  <Button
                    onClick={() => startLogin(`/share/deck/${shareToken}`)}
                    className="rounded-full bg-[#d4af5a] px-6 py-2.5 text-sm font-bold text-[#241021] hover:bg-[#e5c77c]"
                  >
                    سجّل دخولك واحفظها عندك
                  </Button>
                )}
              </div>
            </header>

            <section className="space-y-3">
              <h2 className="font-display text-2xl text-[#371931] dark:text-[#fff3e5]">
                معاينة البطاقات
              </h2>
              {data.cards.length ? (
                data.cards.map((card, index) => (
                  <article
                    key={index}
                    className="rounded-2xl border border-[#371931]/10 bg-white/85 p-4 shadow-sm dark:border-white/10 dark:bg-[#2a1525]"
                  >
                    <p className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">
                      {card.front}
                    </p>
                    <p className="mt-2 border-t border-[#371931]/8 pt-2 text-xs leading-6 text-[#705466] dark:border-white/10 dark:text-[#ead9dd]">
                      {card.back}
                    </p>
                  </article>
                ))
              ) : (
                <p className="rounded-2xl border border-dashed border-[#371931]/15 p-6 text-center text-sm text-[#705466] dark:border-white/15 dark:text-[#ead9dd]">
                  لا توجد بطاقات داخل هذه الحزمة بعد.
                </p>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
