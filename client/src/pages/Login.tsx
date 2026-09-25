import React, { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

import { trpc } from "@/lib/trpc";
import { brandLogos } from "@/lib/brandAssets";

type Mode = "login" | "register";

const COPY = {
  login: {
    title: "أهلًا بعودتك",
    lead: "سجّل دخولك لتكمل يومك من حيث توقفت.",
    submit: "دخول",
    swap: "ليس لديك حساب؟ أنشئ واحدًا",
  },
  register: {
    title: "ابدأ يومك",
    lead: "حساب واحد يحفظ مذاكرتك وعبادتك وتقدّمك.",
    submit: "إنشاء الحساب",
    swap: "لديك حساب بالفعل؟ سجّل الدخول",
  },
} as const;

export default function Login() {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  const copy = COPY[mode];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          mode === "register" ? { name, email, password } : { email, password }
        ),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        toast.error(payload?.error ?? "تعذّر إتمام الطلب. حاول بعد قليل.");
        return;
      }
      // The session cookie is set; refetch so the shell knows who this is.
      await utils.auth.me.invalidate();
      setLocation("/today");
    } catch {
      toast.error("تعذّر الاتصال بالخادم. تحقّق من الشبكة.");
    } finally {
      setPending(false);
    }
  };

  const field =
    "mt-2 w-full rounded-xl border border-[#371931]/12 bg-[#fff3e5] px-3 py-3 text-[#371931] " +
    "dark:border-white/15 dark:bg-white/10 dark:text-[#fff3e5]";

  return (
    <div className="auth-shell relative grid min-h-screen place-items-center overflow-hidden px-4 py-10" dir="rtl">
      {/* Same shelf photograph as the splash, so arriving at the app and
          signing in to it are one place rather than two. Photo and scrim are
          separate layers for the same reason as the splash: filtering them
          together would wash out the overlay and leave legibility depending on
          which part of the image sat behind a given word. */}
      <div className="auth-photo" aria-hidden="true" />
      <div className="auth-scrim" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-md">
        <header className="text-center">
          <img
            src={brandLogos.faviconDark}
            alt=""
            width={192}
            height={192}
            aria-hidden="true"
            className="mx-auto h-24 w-24 object-contain"
          />
          {/* Cream on the scrim, not plum on cream: this header now sits on the
              photograph rather than on a page. 13.6:1 at the darkest point. */}
          <h1 className="mt-4 font-display text-4xl font-bold text-[#fff3e5]">{copy.title}</h1>
          <p className="mt-3 text-sm leading-7 text-[#ead9dd]">{copy.lead}</p>
        </header>

        <form
          onSubmit={submit}
          className="mt-6 rounded-3xl border border-white/15 bg-[#fff3e5]/95 p-6 shadow-2xl backdrop-blur-sm dark:border-white/10 dark:bg-[#2a1525]/95"
        >
          {mode === "register" && (
            <label className="block text-sm font-bold text-[#371931] dark:text-[#fff3e5]">
              الاسم
              <input
                value={name}
                onChange={event => setName(event.target.value)}
                required
                maxLength={120}
                autoComplete="name"
                className={field}
              />
            </label>
          )}

          <label className="mt-4 block text-sm font-bold text-[#371931] dark:text-[#fff3e5]">
            البريد
            <input
              type="email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              required
              autoComplete="email"
              className={field}
            />
          </label>

          <label className="mt-4 block text-sm font-bold text-[#371931] dark:text-[#fff3e5]">
            كلمة المرور
            <input
              type="password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              required
              minLength={8}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              className={field}
            />
            {mode === "register" && (
              <span className="mt-2 block text-xs font-normal text-[#705466] dark:text-[#ead9dd]">
                ثمانية أحرف على الأقل.
              </span>
            )}
          </label>

          <button
            type="submit"
            disabled={pending}
            className="mt-6 w-full rounded-full bg-[#371931] px-5 py-3 font-bold text-[#fff3e5] transition-colors hover:bg-[#5b334f] disabled:opacity-60 dark:bg-ajzakhana-teal dark:hover:bg-ajzakhana-teal-dark"
          >
            {pending ? "لحظة…" : copy.submit}
          </button>

          <button
            type="button"
            onClick={() => setMode(mode === "login" ? "register" : "login")}
            className="mt-4 w-full text-sm font-bold text-[#6b5027] dark:text-[#d4af5a]"
          >
            {copy.swap}
          </button>
        </form>
      </div>
    </div>
  );
}
