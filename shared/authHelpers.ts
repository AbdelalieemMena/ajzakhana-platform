// Pure authentication UX and safety helpers shared between client and server.

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;
export const PASSWORD_RESET_TOKEN_PATTERN = /^[A-Za-z0-9_-]{24,96}$/;

export function isPasswordResetToken(value: unknown): value is string {
  return typeof value === "string" && PASSWORD_RESET_TOKEN_PATTERN.test(value);
}

/**
 * Only allows same-origin relative paths after login/signup, preventing open
 * redirects and looping back to /login or /api/*.
 */
export function safeRedirectAfterLogin(rawNext: string | null | undefined): string {
  if (typeof rawNext !== "string") return "/today";
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return "/today";
  }
  const pathOnly = trimmed.split(/[?#]/)[0] ?? trimmed;
  if (pathOnly === "/login" || pathOnly.startsWith("/api/") || pathOnly === "/api") {
    return "/today";
  }
  return trimmed;
}

export type PasswordStrength = {
  level: "weak" | "medium" | "strong";
  label: string;
  score: number;
};

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return { level: "weak", label: "قصيرة (٨ أحرف على الأقل)", score: 0 };
  }
  let score = 1;
  if (password.length >= 12) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9\s]/.test(password) || (/[a-z]/.test(password) && /[A-Z]/.test(password))) {
    score += 1;
  }
  if (score >= 3) return { level: "strong", label: "قوية", score };
  if (score === 2) return { level: "medium", label: "جيدة", score };
  return { level: "weak", label: "مقبولة — زوّد أرقام أو أحرف أكثر لتبقى أقوى", score };
}
