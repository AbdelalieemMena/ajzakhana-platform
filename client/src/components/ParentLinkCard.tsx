// Feature 9: the student's control over the read-only parent link.
//
// The copy is deliberate about what the link exposes, and says it before the
// link is made rather than after. A student sharing their activity with a
// parent should know exactly how much they are sharing.
import React from "react";
import { Copy, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { IconTile, StatusPill, Surface } from "@/components/ui/surface";
import { trpc } from "@/lib/trpc";
import { shortDate, timeAgo } from "@shared/adminActivity";

export function ParentLinkCard() {
  const utils = trpc.useUtils();
  const tokens = trpc.product.parentView.listTokens.useQuery();

  const generate = trpc.product.parentView.generateToken.useMutation({
    onSuccess: () => {
      toast.success("اتعمل الرابط");
      void utils.product.parentView.listTokens.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const revoke = trpc.product.parentView.revokeToken.useMutation({
    onSuccess: () => {
      toast.success("أُلغي الرابط وما بقاش شغّال");
      void utils.product.parentView.listTokens.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const linkFor = (token: string) => `${window.location.origin}/parent/${token}`;

  const copy = async (token: string) => {
    try {
      await navigator.clipboard.writeText(linkFor(token));
      toast.success("اتنسخ الرابط");
    } catch {
      toast.error("تعذّر النسخ. انسخه يدويًا من الشريط.");
    }
  };

  return (
    <Surface as="section" className="p-6">
      <div className="flex items-start gap-3">
        <IconTile tone="teal"><ShieldCheck className="h-5 w-5" /></IconTile>
        <div className="min-w-0">
          <p className="section-kicker text-sm font-bold text-[#9b7b3d] dark:text-[#d4af5a]">للقراءة فقط</p>
          <h2 className="mt-1 font-display text-2xl text-[#371931] dark:text-[#fff3e5]">مشاركة مع ولي الأمر</h2>
          <p className="mt-2 text-sm leading-6 text-[#705466] dark:text-[#ead9dd]">
            رابط يعرض اسمك الأول وأربعة أرقام بس: أيام متواصلة، مهام خلّصتها، ساعات مذاكرة،
            وعدد غرفك. مفيش تفاصيل مهام ولا عبادة ولا بريد، ومحدش يقدر يغيّر حاجة منه.
          </p>
        </div>
      </div>

      <Button
        disabled={generate.isPending}
        onClick={() => generate.mutate({ label: null })}
        className="mt-4 bg-ajzakhana-teal text-white hover:bg-ajzakhana-teal-dark"
      >
        {generate.isPending ? "جارٍ…" : "اعمل رابط جديد"}
      </Button>

      {tokens.data?.length ? (
        <ul className="mt-4 space-y-2">
          {tokens.data.map((token) => (
            <li key={token.id} className="rounded-2xl bg-[#ead9dd]/60 p-3 dark:bg-white/5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">{token.label}</p>
                  <p className="mt-0.5 text-[11px] text-[#705466] dark:text-[#ead9dd]">
                    أُنشئ {shortDate(token.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {/* Whether anyone has opened it is the one honest signal that
                      a shared credential is live. */}
                  {token.lastViewedAt ? (
                    <StatusPill tone="teal">فُتح {timeAgo(token.lastViewedAt)}</StatusPill>
                  ) : (
                    <StatusPill tone="neutral">ما اتفتحش بعد</StatusPill>
                  )}
                  <Button size="sm" variant="outline" onClick={() => copy(token.token)} aria-label="انسخ الرابط">
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`إلغاء ${token.label}`}
                    disabled={revoke.isPending}
                    onClick={() => revoke.mutate({ tokenId: token.id })}
                    className="border-[#A33B45]/40 text-[#A33B45]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <p className="mt-2 truncate rounded-lg bg-white/70 px-2 py-1 text-[10px] text-[#705466] dark:bg-white/5 dark:text-[#ead9dd]" dir="ltr">
                /parent/{token.token.slice(0, 12)}…
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-xs text-[#705466] dark:text-[#ead9dd]">مفيش روابط دلوقتي.</p>
      )}
    </Surface>
  );
}
