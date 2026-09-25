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

// C-08: the share page writes this cookie, and until 25 September 2026 nothing
// read it. The only reader used to be the OAuth callback, deleted with the
// provider in ae92312, so `users.referredByShareToken` stayed null for every
// account and the funnel's referral row measured zero while looking healthy.
//
// Parsed here rather than with the `cookie` package so the same function runs
// in a plain unit test: attribution is the thing that broke silently, so it is
// the thing that needs coverage that does not depend on a database.
export function readReferralCookie(cookieHeader: string | undefined | null): string | null {
  if (!cookieHeader) return null;
  for (const pair of cookieHeader.split(";")) {
    const separator = pair.indexOf("=");
    if (separator < 0) continue;
    if (pair.slice(0, separator).trim() !== REFERRAL_COOKIE) continue;
    // A malformed value is dropped, never stored: the column is varchar(64) and
    // joins against achievement_shares.shareToken, so a token that cannot match
    // one would only inflate the metric it exists to measure.
    return sanitizeShareToken(decodeURIComponent(pair.slice(separator + 1).trim()));
  }
  return null;
}

// Attribution is one-shot. Left in place, a cookie would credit the same share
// with every later sign-up from that browser — a shared campus laptop would
// read as a referral streak.
export const CLEARED_REFERRAL_COOKIE = `${REFERRAL_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
