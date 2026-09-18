import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

import { trpc } from "@/lib/trpc";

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
    "mt-2 w-full rounded-xl border border-[#371931]/10 bg-[#fff3e5] px-3 py-3 text-[#371931]";

  return (
    <div className="grid min-h-screen place-items-center bg-[#fff3e5] px-4 py-10" dir="rtl">
      <div className="w-full max-w-md">
        <header className="text-center">
          <h1 className="font-display text-4xl font-bold text-[#371931]">{copy.title}</h1>
          <p className="mt-3 text-sm leading-7 text-[#705466]">{copy.lead}</p>
        </header>

        <form
          onSubmit={submit}
          className="mt-6 rounded-3xl border border-[#371931]/10 bg-white/80 p-6"
        >
          {mode === "register" && (
            <label className="block text-sm font-bold text-[#371931]">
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

          <label className="mt-4 block text-sm font-bold text-[#371931]">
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

          <label className="mt-4 block text-sm font-bold text-[#371931]">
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
              <span className="mt-2 block text-xs font-normal text-[#705466]">
                ثمانية أحرف على الأقل.
              </span>
            )}
          </label>

          <button
            type="submit"
            disabled={pending}
            className="mt-6 w-full rounded-full bg-[#371931] px-5 py-3 font-bold text-[#fff3e5] disabled:opacity-60"
          >
            {pending ? "لحظة…" : copy.submit}
          </button>

          <button
            type="button"
            onClick={() => setMode(mode === "login" ? "register" : "login")}
            className="mt-4 w-full text-sm text-[#9b7b3d]"
          >
            {copy.swap}
          </button>
        </form>
      </div>
    </div>
  );
}
