import React, { useMemo, useState, type FormEvent } from "react";
import { Eye, EyeOff, KeyRound, Send, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useLocation } from "wouter";

import { trpc } from "@/lib/trpc";
import { brandLogos } from "@/lib/brandAssets";
import {
  evaluatePasswordStrength,
  isPasswordResetToken,
  PASSWORD_MIN_LENGTH,
  safeRedirectAfterLogin,
} from "@shared/authHelpers";

type Mode = "login" | "register" | "forgot" | "reset";

const COPY = {
  login: {
    title: "أهلًا بعودتك",
    lead: "سجّل دخولك لتكمل يومك من حيث توقفت.",
    submit: "دخول",
  },
  register: {
    title: "ابدأ يومك",
    lead: "حساب واحد يحفظ مذاكرتك وعبادتك وتقدّمك.",
    submit: "إنشاء الحساب",
  },
  forgot: {
    title: "نسيت كلمة المرور؟",
    lead: "لو حسابك مربوط ببوت Telegram هنبعتلك رابط تعيين كلمة مرور جديدة على الخاص، أو تقدر تنشئ حساب جديد فورًا.",
    submit: "أرسل رابط الاسترجاع",
  },
  reset: {
    title: "كلمة مرور جديدة",
    lead: "اختَر كلمة مرور جديدة وارجع لمساحتك فورًا.",
    submit: "حفظ والدخول",
  },
} as const;

function readInitialParams(): { next: string; resetToken: string | null } {
  if (typeof window === "undefined") return { next: "/today", resetToken: null };
  const params = new URLSearchParams(window.location.search);
  const next = safeRedirectAfterLogin(params.get("next"));
  const rawReset = params.get("reset");
  return {
    next,
    resetToken: isPasswordResetToken(rawReset) ? rawReset : null,
  };
}

export default function Login() {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const initial = useMemo(() => readInitialParams(), []);
  const [mode, setMode] = useState<Mode>(initial.resetToken ? "reset" : "login");
  const [resetToken] = useState<string | null>(initial.resetToken);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [inlineError, setInlineError] = useState<{ status: number; message: string } | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  const copy = COPY[mode];
  const strength = evaluatePasswordStrength(password);

  const switchMode = (nextMode: Mode) => {
    setMode(nextMode);
    setInlineError(null);
    setResetNotice(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setInlineError(null);
    setResetNotice(null);

    if (mode === "reset" && password !== confirmPassword) {
      setInlineError({ status: 400, message: "كلمتا المرور غير متطابقتين." });
      return;
    }

    setPending(true);
    try {
      if (mode === "forgot") {
        const response = await fetch("/api/auth/request-reset", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const payload = (await response.json().catch(() => null)) as
          | { message?: string; error?: string }
          | null;
        if (!response.ok) {
          const message = payload?.error ?? "تعذّر إتمام الطلب. حاول بعد قليل.";
          setInlineError({ status: response.status, message });
          toast.error(message);
          return;
        }
        setResetNotice(payload?.message ?? "تم إرسال تعليمات الاسترجاع.");
        return;
      }

      if (mode === "reset") {
        const response = await fetch("/api/auth/reset-password", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token: resetToken, password }),
        });
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        if (!response.ok) {
          const message = payload?.error ?? "رابط إعادة التعيين غير صالح أو انتهت صلاحيته.";
          setInlineError({ status: response.status, message });
          toast.error(message);
          return;
        }
        toast.success("تم تحديث كلمة المرور — أهلًا بعودتك!");
        await utils.auth.me.invalidate();
        setLocation(initial.next);
        return;
      }

      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          mode === "register" ? { name, email, password } : { email, password }
        ),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        const message = payload?.error ?? "تعذّر إتمام الطلب. حاول بعد قليل.";
        setInlineError({ status: response.status, message });
        toast.error(message);
        return;
      }
      await utils.auth.me.invalidate();
      setLocation(initial.next);
    } catch {
      toast.error("تعذّر الاتصال بالخادم. تحقّق من الشبكة.");
    } finally {
      setPending(false);
    }
  };

  const field =
    "mt-2 w-full rounded-xl border border-[#371931]/12 bg-[#fff3e5] px-3 py-3 text-[#371931] " +
    "outline-none transition focus:border-[#9b7b3d] focus:ring-2 focus:ring-[#9b7b3d]/20 " +
    "dark:border-white/15 dark:bg-white/10 dark:text-[#fff3e5]";

  return (
    <div className="auth-shell relative grid min-h-screen place-items-center overflow-hidden px-4 py-10" dir="rtl">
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
          <h1 className="mt-4 font-display text-4xl font-bold text-[#fff3e5]">{copy.title}</h1>
          <p className="mt-3 text-sm leading-7 text-[#ead9dd]">{copy.lead}</p>
        </header>

        <form
          onSubmit={submit}
          className="mt-6 rounded-3xl border border-white/15 bg-[#fff3e5]/95 p-6 shadow-2xl backdrop-blur-sm dark:border-white/10 dark:bg-[#2a1525]/95"
        >
          {(mode === "login" || mode === "register") && (
            <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-[#ead9dd]/80 p-1 dark:bg-white/10" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                onClick={() => switchMode("login")}
                className={`rounded-xl py-2 text-sm font-bold transition ${
                  mode === "login"
                    ? "bg-[#371931] text-[#fff3e5] shadow-sm dark:bg-[#9b7b3d] dark:text-[#2a1525]"
                    : "text-[#705466] dark:text-[#ead9dd]"
                }`}
              >
                دخول
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                onClick={() => switchMode("register")}
                className={`rounded-xl py-2 text-sm font-bold transition ${
                  mode === "register"
                    ? "bg-[#371931] text-[#fff3e5] shadow-sm dark:bg-[#9b7b3d] dark:text-[#2a1525]"
                    : "text-[#705466] dark:text-[#ead9dd]"
                }`}
              >
                حساب جديد
              </button>
            </div>
          )}

          {mode === "register" && (
            <label className="block text-sm font-bold text-[#371931] dark:text-[#fff3e5]">
              الاسم
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={120}
                autoComplete="name"
                placeholder="اسمك كما تحب أن يظهر"
                className={field}
              />
            </label>
          )}

          {mode !== "reset" && (
            <label className="mt-4 block text-sm font-bold text-[#371931] dark:text-[#fff3e5]">
              البريد الإلكتروني
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoComplete="email"
                dir="ltr"
                placeholder="you@example.com"
                className={`${field} text-left`}
              />
            </label>
          )}

          {mode !== "forgot" && (
            <label className="mt-4 block text-sm font-bold text-[#371931] dark:text-[#fff3e5]">
              {mode === "reset" ? "كلمة المرور الجديدة" : "كلمة المرور"}
              <span className="relative mt-2 block">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={PASSWORD_MIN_LENGTH}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  className={`${field} mt-0 pl-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  className="absolute inset-y-0 left-0 grid w-11 place-items-center text-[#705466] hover:text-[#371931] dark:text-[#ead9dd]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </span>
              {(mode === "register" || mode === "reset") && password.length > 0 && (
                <span
                  className={`mt-2 block text-xs font-bold ${
                    strength.level === "strong"
                      ? "text-[#2F6B4F] dark:text-[#8fd3b4]"
                      : strength.level === "medium"
                        ? "text-[#9b7b3d] dark:text-[#d4af5a]"
                        : "text-[#A33B45] dark:text-[#f2a7ad]"
                  }`}
                >
                  قوة كلمة المرور: {strength.label}
                </span>
              )}
              {(mode === "register" || mode === "reset") && password.length === 0 && (
                <span className="mt-2 block text-xs font-normal text-[#705466] dark:text-[#ead9dd]">
                  ثمانية أحرف على الأقل.
                </span>
              )}
            </label>
          )}

          {mode === "reset" && (
            <label className="mt-4 block text-sm font-bold text-[#371931] dark:text-[#fff3e5]">
              تأكيد كلمة المرور الجديدة
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                minLength={PASSWORD_MIN_LENGTH}
                autoComplete="new-password"
                className={field}
              />
            </label>
          )}

          {mode === "login" && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => switchMode("forgot")}
                className="text-xs font-bold text-[#6b5027] underline-offset-4 hover:underline dark:text-[#d4af5a]"
              >
                نسيت كلمة المرور؟
              </button>
            </div>
          )}

          {inlineError && (
            <div
              role="alert"
              className="mt-4 space-y-2 rounded-2xl border border-[#A33B45]/25 bg-[#A33B45]/10 p-3 text-xs leading-6 text-[#8a2f38] dark:border-[#A33B45]/40 dark:bg-[#A33B45]/20 dark:text-[#f2a7ad]"
            >
              <p className="font-bold">{inlineError.message}</p>
              {mode === "login" && inlineError.status === 401 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-bold text-[#371931] shadow-sm dark:bg-white/15 dark:text-[#fff3e5]"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    استرجعها عبر Telegram
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="inline-flex items-center gap-1 rounded-full bg-[#371931] px-3 py-1 font-bold text-[#fff3e5] dark:bg-[#9b7b3d] dark:text-[#2a1525]"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    اعمل حساب جديد
                  </button>
                </div>
              )}
              {mode === "register" && inlineError.status === 409 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="rounded-full bg-[#371931] px-3 py-1 font-bold text-[#fff3e5] dark:bg-[#9b7b3d] dark:text-[#2a1525]"
                  >
                    سجّل الدخول بهذا البريد
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="rounded-full bg-white px-3 py-1 font-bold text-[#371931] dark:bg-white/15 dark:text-[#fff3e5]"
                  >
                    نسيت كلمة المرور؟
                  </button>
                </div>
              )}
              {mode === "reset" && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="rounded-full bg-[#371931] px-3 py-1 font-bold text-[#fff3e5]"
                  >
                    اطلب رابطًا جديدًا
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="rounded-full bg-white px-3 py-1 font-bold text-[#371931]"
                  >
                    حساب جديد
                  </button>
                </div>
              )}
            </div>
          )}

          {resetNotice && (
            <div
              role="status"
              className="mt-4 space-y-2.5 rounded-2xl border border-[#2F6B4F]/25 bg-[#2F6B4F]/10 p-3.5 text-xs leading-6 text-[#245640] dark:border-[#8fd3b4]/30 dark:bg-[#2F6B4F]/20 dark:text-[#8fd3b4]"
            >
              <p className="flex items-start gap-2 font-bold">
                <Send className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{resetNotice}</span>
              </p>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#371931] px-3.5 py-1.5 text-xs font-bold text-[#fff3e5] dark:bg-[#9b7b3d] dark:text-[#2a1525]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                اعمل حساب جديد الآن
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={pending}
            className="mt-6 w-full rounded-full bg-[#371931] px-5 py-3 font-bold text-[#fff3e5] transition-colors hover:bg-[#5b334f] disabled:opacity-60 dark:bg-ajzakhana-teal dark:hover:bg-ajzakhana-teal-dark"
          >
            {pending ? "لحظة…" : copy.submit}
          </button>

          {mode === "forgot" ? (
            <div className="mt-4 flex flex-col gap-2 rounded-2xl bg-[#ead9dd]/70 p-3 text-center text-xs leading-6 text-[#5b334f] dark:bg-white/5 dark:text-[#ead9dd]">
              <p>مش رابط حسابك بـ Telegram قبل كده؟</p>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className="font-bold text-[#371931] underline dark:text-[#d4af5a]"
              >
                أنشئ حساب جديد ببريد مختلف وابدأ فورًا
              </button>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => switchMode(mode === "login" ? "register" : "login")}
            className="mt-4 w-full text-sm font-bold text-[#6b5027] dark:text-[#d4af5a]"
          >
            {mode === "login"
              ? "ليس لديك حساب؟ أنشئ واحدًا"
              : "العودة لتسجيل الدخول"}
          </button>
        </form>
      </div>
    </div>
  );
}
