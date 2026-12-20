import React, { useState, type FormEvent } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { evaluatePasswordStrength, PASSWORD_MIN_LENGTH } from "@shared/authHelpers";

const fieldClass =
  "mt-1.5 w-full rounded-2xl border border-[#371931]/12 bg-[#ead9dd] px-4 py-3 text-sm text-[#371931] outline-none transition focus:border-[#9b7b3d] focus:ring-2 focus:ring-[#9b7b3d]/15 dark:border-white/10 dark:bg-[#371931] dark:text-[#fff3e5]";

export function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);

  const strength = evaluatePasswordStrength(newPassword);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("كلمتا المرور الجديدتان غير متطابقتين.");
      return;
    }
    setPending(true);
    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        toast.error(payload?.error ?? "تعذّر تغيير كلمة المرور الآن.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("تم تغيير كلمة المرور بنجاح.");
    } catch {
      toast.error("تعذّر الاتصال بالخادم.");
    } finally {
      setPending(false);
    }
  };

  return (
    <section
      className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-6 shadow-[0_18px_50px_rgba(55,25,49,.05)] dark:border-white/10 dark:bg-white/[.06]"
      dir="rtl"
    >
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#371931]/10 text-[#371931] dark:bg-white/10 dark:text-[#fff3e5]">
          <KeyRound className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-bold text-[#9b7b3d]">الأمان</p>
          <h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">تغيير كلمة المرور</h2>
          <p className="mt-1 text-sm leading-6 text-[#705466] dark:text-[#ead9dd]">
            غيّر كلمة مرور حسابك في أي وقت. لو ربطت حسابك بـ Telegram هتقدر تسترجعها لو نسيتها.
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="mt-5 grid gap-4 md:grid-cols-3">
        <label className="text-xs font-bold text-[#705466] dark:text-[#fff3e5]">
          كلمة المرور الحالية
          <span className="relative block">
            <input
              type={showPassword ? "text" : "password"}
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
              autoComplete="current-password"
              className={`${fieldClass} pl-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "إخفاء كلمات المرور" : "إظهار كلمات المرور"}
              className="absolute inset-y-0 left-0 grid w-10 place-items-center pt-1.5 text-[#705466] dark:text-[#ead9dd]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </span>
        </label>

        <label className="text-xs font-bold text-[#705466] dark:text-[#fff3e5]">
          كلمة المرور الجديدة
          <input
            type={showPassword ? "text" : "password"}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            required
            minLength={PASSWORD_MIN_LENGTH}
            autoComplete="new-password"
            className={fieldClass}
          />
          {newPassword.length > 0 && (
            <span className="mt-1 block text-[11px] font-bold text-[#9b7b3d]">
              {strength.label}
            </span>
          )}
        </label>

        <label className="text-xs font-bold text-[#705466] dark:text-[#fff3e5]">
          تأكيد الجديدة
          <input
            type={showPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            minLength={PASSWORD_MIN_LENGTH}
            autoComplete="new-password"
            className={fieldClass}
          />
        </label>

        <div className="md:col-span-3 flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="rounded-full bg-[#371931] px-6 py-2.5 text-sm font-bold text-[#fff3e5] transition hover:-translate-y-0.5 hover:bg-[#5b334f] disabled:opacity-50 dark:bg-[#9b7b3d] dark:text-[#2a1525]"
          >
            {pending ? "جارٍ التحديث…" : "تحديث كلمة المرور"}
          </button>
        </div>
      </form>
    </section>
  );
}
