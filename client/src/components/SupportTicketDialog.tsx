// "تواصل معنا" — the student side of the in-app ticket box.
//
// NFR-CST-01 means there is no mail provider and no helpdesk service, so this
// writes a row and nothing else happens: no confirmation email, no push, no
// auto-reply. The copy says so plainly rather than implying a reply is on its
// way, and it offers the WhatsApp support number for anything urgent — that is
// the only route to a human that does not depend on the operator opening the
// panel.
import React, { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { useSupportContact } from "@/hooks/useSupportContact";
import { TICKET_STATUS_LABELS, shortDate, type TicketStatusKey } from "@shared/adminActivity";

const SUBJECT_MAX = 120;
const BODY_MAX = 4_000;

export function SupportTicketDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (next: boolean) => void }) {
  const utils = trpc.useUtils();
  const contact = useSupportContact();
  const mine = trpc.business.support.myTickets.useQuery(undefined, { enabled: open });
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  const create = trpc.business.support.createTicket.useMutation({
    onSuccess: () => {
      setSubject("");
      setBody("");
      toast.success("وصلنا طلبك. سنقرأه ونردّ من هنا.");
      void utils.business.support.myTickets.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const canSend = subject.trim().length >= 3 && body.trim().length >= 10 && !create.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">تواصل معنا</DialogTitle>
          <DialogDescription>
            اكتب مشكلتك أو سؤالك. يقرأها فريق التشغيل ويردّ عليك هنا نفسه.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <label className="block text-xs font-bold text-[#705466]">
            الموضوع
            <Input
              value={subject}
              maxLength={SUBJECT_MAX}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="مثال: تأخر تأكيد التحويل"
              className="mt-2"
            />
          </label>
          <label className="block text-xs font-bold text-[#705466]">
            الرسالة
            <textarea
              value={body}
              maxLength={BODY_MAX}
              onChange={(event) => setBody(event.target.value)}
              rows={5}
              placeholder="اشرح ما حدث بالتفصيل، ومتى."
              className="mt-2 w-full rounded-xl border border-[#371931]/12 bg-white px-3 py-2 text-sm outline-none focus:border-[#705466]"
            />
            <span className="mt-1 block text-[10px] font-normal text-[#705466]">{body.length} / {BODY_MAX}</span>
          </label>
          <Button
            disabled={!canSend}
            onClick={() => create.mutate({ subject, body })}
            className="w-full bg-[#371931] text-[#fff3e5] hover:bg-[#5b334f]"
          >
            {create.isPending ? "جارٍ الإرسال…" : "إرسال"}
          </Button>
          {/* Honest about what does not happen. */}
          <p className="text-[11px] leading-5 text-[#705466]">
            لن يصلك بريد ولا إشعار — افتح هذه النافذة لقراءة الرد. وللأمر العاجل:{" "}
            <a href={contact.whatsappUrl} target="_blank" rel="noreferrer" className="font-bold underline">راسلنا على واتساب</a>.
          </p>
        </div>

        {mine.data?.length ? (
          <div className="mt-2 border-t border-[#371931]/10 pt-4">
            <p className="text-xs font-bold text-[#705466]">طلباتك السابقة</p>
            <ul className="mt-2 space-y-2">
              {mine.data.map((ticket) => (
                <li key={ticket.id} className="rounded-xl bg-[#ead9dd]/60 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-[#371931]">{ticket.subject}</strong>
                    <span className="shrink-0 text-[10px] text-[#705466]">
                      {TICKET_STATUS_LABELS[ticket.status as TicketStatusKey] ?? ticket.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] text-[#705466]">{shortDate(ticket.createdAt)}</p>
                  {ticket.adminNote ? (
                    <p className="mt-2 whitespace-pre-wrap rounded-lg bg-white/80 p-2 leading-6 text-[#371931]">
                      <strong className="text-[#9b7b3d]">ردّ الفريق: </strong>{ticket.adminNote}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
