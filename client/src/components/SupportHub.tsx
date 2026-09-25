import React, { FormEvent, useState } from "react";
import { LifeBuoy, Mail, MessageCircle, PhoneCall, Send, X } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { SupportTicketDialog } from "@/components/SupportTicketDialog";
import { buildSupportLinks } from "@/lib/supportLinks";
import { useSupportContact } from "@/hooks/useSupportContact";

export default function SupportHub({ initialOpen = false }: { initialOpen?: boolean }) {
  const contact = useSupportContact();
  const { user } = useAuth();
  const [open, setOpen] = useState(initialOpen);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [name, setName] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [emailUrl, setEmailUrl] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { whatsappUrl: nextWhatsappUrl, emailUrl: nextEmailUrl } = buildSupportLinks(name.trim(), suggestion.trim(), contact);
    setWhatsappUrl(nextWhatsappUrl);
    setEmailUrl(nextEmailUrl);
    setSubmitted(true);

    window.open(nextWhatsappUrl, "_blank", "noopener,noreferrer");
    window.open(nextEmailUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="fixed bottom-5 right-5 z-[70]" dir="rtl">
      {/* Mounted only while open: a closed dialog should cost nothing, and
          mounting it eagerly ran its queries on every page of the student app. */}
      {user && ticketOpen ? <SupportTicketDialog open onOpenChange={setTicketOpen} /> : null}
      {open && (
        <section className="mb-3 w-[min(92vw,360px)] overflow-hidden rounded-[1.6rem] border border-[#371931]/12 bg-[#ead9dd] text-[#371931] shadow-[0_24px_70px_rgba(55,25,49,.24)] dark:border-[#fff3e5]/12 dark:bg-[#371931] dark:text-[#fff3e5]" role="dialog" aria-label="الدعم واقتراحات التحسين">
          <div className="flex items-start justify-between gap-4 bg-[#371931] px-5 py-4 text-[#fff3e5]">
            <div>
              <p className="text-xs font-bold tracking-[.12em] text-[#9b7b3d]">مساحتك مسموعة</p>
              <h2 className="mt-1 font-display text-2xl">كيف نطوّر أجزخانة معًا؟</h2>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-white/10 transition hover:bg-white/20" aria-label="إغلاق الدعم"><X className="h-4 w-4" /></button>
          </div>
          <div className="p-5">
            <div className="mb-5">
              <p className="mb-2 text-xs font-bold text-[#705466] dark:text-[#fff3e5]">تواصل سريع</p>
              <div className="grid grid-cols-3 gap-2">
                <a href={contact.whatsappUrl} target="_blank" rel="noreferrer" className="inline-flex flex-col items-center justify-center gap-1 rounded-xl bg-[#5b334f] px-2 py-2.5 text-xs font-bold text-white transition hover:-translate-y-0.5" aria-label="فتح محادثة واتساب"><MessageCircle className="h-4 w-4" /> واتساب</a>
                <a href={`mailto:${contact.email}`} className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-[#371931]/15 px-2 py-2.5 text-xs font-bold transition hover:-translate-y-0.5 dark:border-white/15" aria-label="إرسال بريد إلكتروني"><Mail className="h-4 w-4" /> البريد</a>
                <a href={contact.telUrl} className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-[#371931]/15 px-2 py-2.5 text-xs font-bold transition hover:-translate-y-0.5 dark:border-white/15" aria-label="الاتصال الهاتفي"><PhoneCall className="h-4 w-4" /> اتصال</a>
              </div>
              {user ? (
                <button
                  type="button"
                  onClick={() => { setTicketOpen(true); setOpen(false); }}
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#371931]/15 px-3 py-2.5 text-xs font-bold transition hover:-translate-y-0.5 dark:border-white/15"
                >
                  <LifeBuoy className="h-4 w-4" /> افتح تذكرة دعم داخل أجزخانة
                </button>
              ) : null}
            </div>
            {!submitted ? (
              <form onSubmit={handleSubmit} className="space-y-3">
                <p className="text-sm leading-6 text-[#705466] dark:text-[#fff3e5]">أرسل فكرتك برسالة جاهزة إلى واتساب والبريد. لن نطلب منك تسجيلًا إضافيًا.</p>
                <label className="block text-sm font-bold" htmlFor="suggestion-name">اسمك (اختياري)</label>
                <input id="suggestion-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="مثال: عبدالعليم" className="w-full rounded-xl border border-[#371931]/12 bg-white/70 px-3 py-2.5 text-sm outline-none transition placeholder:text-[#5b334f] focus:border-[#9b7b3d] focus:ring-2 focus:ring-[#9b7b3d]/20 dark:border-white/12 dark:bg-white/8" />
                <label className="block text-sm font-bold" htmlFor="suggestion-message">اقتراحك</label>
                <textarea id="suggestion-message" required minLength={8} value={suggestion} onChange={(event) => setSuggestion(event.target.value)} placeholder="ما الشيء الذي سيجعل تجربتك أفضل؟" rows={4} className="w-full resize-none rounded-xl border border-[#371931]/12 bg-white/70 px-3 py-2.5 text-sm leading-6 outline-none transition placeholder:text-[#5b334f] focus:border-[#9b7b3d] focus:ring-2 focus:ring-[#9b7b3d]/20 dark:border-white/12 dark:bg-white/8" />
                <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#371931] px-4 py-3 text-sm font-bold text-[#fff3e5] transition hover:-translate-y-0.5 hover:bg-[#5b334f] active:scale-[.98]"><Send className="h-4 w-4" /> إرسال الاقتراح</button>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#ead9dd] p-4 text-sm leading-6 text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5]">تم تجهيز الرسالة. إذا لم يفتح أحد التطبيقين تلقائيًا، استخدم الزرين بالأسفل لإرسالها يدويًا.</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <a href={whatsappUrl} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#5b334f] px-3 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5"><MessageCircle className="h-4 w-4" /> واتساب</a>
                  <a href={emailUrl} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#371931]/15 px-3 py-3 text-sm font-bold transition hover:-translate-y-0.5 dark:border-white/15"><Mail className="h-4 w-4" /> البريد</a>
                </div>
                <button type="button" onClick={() => { setSubmitted(false); setSuggestion(""); }} className="w-full text-center text-xs font-bold text-[#371931] underline-offset-4 hover:underline dark:text-[#fff3e5]">إرسال اقتراح آخر</button>
              </div>
            )}
          </div>
        </section>
      )}
      <button type="button" onClick={() => setOpen((current) => !current)} className="support-pulse group grid h-14 w-14 place-items-center rounded-full bg-[#371931] text-[#fff3e5] shadow-[0_14px_35px_rgba(55,25,49,.28)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_18px_42px_rgba(55,25,49,.36)] active:scale-95" aria-label={open ? "إغلاق الدعم" : "فتح الدعم والاقتراحات"} title="الدعم والاقتراحات">
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5 transition group-hover:scale-110" />}
        <span className="pointer-events-none absolute bottom-full left-0 mb-2 w-max rounded-full bg-[#371931] px-3 py-1.5 text-xs font-bold text-[#fff3e5] opacity-0 transition group-hover:opacity-100">دعم واقتراحات</span>
      </button>
    </div>
  );
}
