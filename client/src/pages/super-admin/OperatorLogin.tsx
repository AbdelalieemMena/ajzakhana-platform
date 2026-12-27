import React, { useState, type FormEvent } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { brandLogos } from "@/lib/brandAssets";
import { cmsApi } from "@/lib/cmsApi";
import { trpc } from "@/lib/trpc";
import { fieldClass, primaryBtn } from "./widgets";

export type CmsOperatorUser = { email: string; role: string };

export default function OperatorLogin({
  title = "سجّل دخول المشرف",
  text = "لوحة التشغيل والاستوديو مستقلتان عن موقع الطالب. حساب سوبر أدمن واحد يفتح الاثنين.",
  surface = "admin",
  onCmsReady,
}: {
  title?: string;
  text?: string;
  surface?: "admin" | "studio";
  onCmsReady?: (user: CmsOperatorUser) => void;
}) {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-[#F6F3F5] px-4 py-10" dir="rtl">
      <OperatorLoginCard
        title={title}
        text={text}
        surface={surface}
        onCmsReady={onCmsReady}
      />
    </div>
  );
}

export function OperatorLoginCard({
  title = "سجّل دخول المشرف",
  text = "لوحة التشغيل والاستوديو مستقلتان عن موقع الطالب. حساب سوبر أدمن واحد يفتح الاثنين.",
  surface = "admin",
  onCmsReady,
}: {
  title?: string;
  text?: string;
  surface?: "admin" | "studio";
  onCmsReady?: (user: CmsOperatorUser) => void;
}) {
  const utils = trpc.useUtils();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setPending(true);
    try {
      const normalizedEmail = email.trim();
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, password }),
      });

      if (response.ok) {
        await utils.auth.me.invalidate();
        toast.success("أهلًا بك في مركز التحكم");
        return;
      }

      // Studio also supports standalone env-configured password login
      // (CMS_ADMIN_PASSWORD / CMS_ADMIN_PASSWORD_HASH) from the same form.
      if (surface === "studio" && response.status === 401 && onCmsReady) {
        try {
          const operator = await cmsApi.login(normalizedEmail, password);
          onCmsReady(operator);
          toast.success("تم فتح استوديو المحتوى");
          return;
        } catch {
          // Fall through to the standard failure message below.
        }
      }

      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      const message = payload?.error ?? "البريد أو كلمة المرور غير صحيحة.";
      setErrorMessage(message);
    } catch {
      setErrorMessage("تعذّر الاتصال بالخادم. تحقّق من الشبكة.");
    } finally {
      setPending(false);
    }
  };

  const nextPath = surface === "studio" ? "/studio" : "/admin";

  return (
    <section className="w-full max-w-md rounded-3xl border border-[#371931]/10 bg-white p-7 shadow-[0_20px_60px_rgba(55,25,49,.08)] sm:p-8">
      <div className="text-center">
        <img src={brandLogos.wordmarkLight} alt="أجزخانة" className="mx-auto h-11 w-auto object-contain" />
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#371931]/8 px-3 py-1 text-[11px] font-bold text-[#371931]">
          <LockKeyhole className="h-3.5 w-3.5" />
          {surface === "studio" ? "استوديو المحتوى" : "لوحة التشغيل"}
        </span>
        <h1 className="mt-3 font-display text-3xl text-[#371931]">{title}</h1>
        <p className="mt-2 text-xs leading-6 text-[#705466]">{text}</p>
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4 text-right">
        <label className="block text-xs font-bold text-[#371931]">
          البريد الإلكتروني
          <input
            type="email"
            required
            dir="ltr"
            autoComplete="username"
            placeholder="admin@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={`${fieldClass} mt-1.5 text-left`}
          />
        </label>

        <label className="block text-xs font-bold text-[#371931]">
          كلمة المرور
          <span className="relative mt-1.5 block">
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={1}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={`${fieldClass} mt-0 pl-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
              className="absolute inset-y-0 left-0 grid w-10 place-items-center text-[#705466] hover:text-[#371931]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </span>
        </label>

        {errorMessage ? (
          <p role="alert" className="rounded-xl border border-[#A33B45]/25 bg-[#A33B45]/10 px-3 py-2.5 text-xs font-bold leading-5 text-[#8a2f38]">
            {errorMessage}
          </p>
        ) : null}

        <button type="submit" disabled={pending} className={`${primaryBtn} w-full py-3`}>
          {pending ? "جارٍ الدخول…" : surface === "studio" ? "دخول الاستوديو" : "دخول لوحة التشغيل"}
        </button>

        <div className="flex items-center justify-between pt-1 text-xs">
          <a href={`/login?next=${encodeURIComponent(nextPath)}`} className="font-bold text-[#6b5027] hover:underline">
            نسيت كلمة المرور؟
          </a>
          <a href="/" className="text-[#705466] hover:text-[#371931]">
            العودة للموقع
          </a>
        </div>
      </form>
    </section>
  );
}
