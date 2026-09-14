export const SHARE_TOKEN_PATTERN = /^[a-f0-9]{64}$/;
export const REFERRAL_COOKIE = "ajzakhana_ref";

export function sanitizeShareToken(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const token = value.trim().toLowerCase();
  return SHARE_TOKEN_PATTERN.test(token) ? token : null;
}

export function rememberReferralToken(token: string | null): string | null {
  return sanitizeShareToken(token);
}
