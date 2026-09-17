import { LockKeyhole } from "lucide-react";
import { startLogin } from "@/const";
import { primaryBtn } from "./widgets";

export default function OperatorLogin({
  title = "سجّل دخول المشرف",
  text = "لوحة التشغيل والاستوديو مستقلتان عن موقع الطالب. نفس حساب السوبر أدمن يفتح الاثنين.",
}: {
  title?: string;
  text?: string;
}) {
  return (
    <div className="grid min-h-screen place-items-center bg-[#F6F3F5] px-4" dir="rtl">
      <OperatorLoginCard title={title} text={text} />
    </div>
  );
}

export function OperatorLoginCard({
  title = "سجّل دخول المشرف",
  text = "لوحة التشغيل والاستوديو مستقلتان عن موقع الطالب. نفس حساب السوبر أدمن يفتح الاثنين.",
}: {
  title?: string;
  text?: string;
}) {
  return (
    <section className="w-full max-w-md rounded-2xl border border-[#371931]/10 bg-white p-8 text-center">
      <LockKeyhole className="mx-auto h-7 w-7 text-[#371931]" />
      <h1 className="mt-4 font-display text-3xl text-[#371931]">{title}</h1>
      <p className="mt-2 text-sm leading-7 text-[#705466]">{text}</p>
      <button type="button" onClick={() => startLogin()} className={`${primaryBtn} mt-5 w-full`}>
        ابدأ الدخول
      </button>
    </section>
  );
}
