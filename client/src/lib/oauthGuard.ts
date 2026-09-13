export const OAUTH_ATTEMPT_KEY = "manus-oauth-attempt-started-at";
export const OAUTH_ATTEMPT_TTL_MS = 10 * 60 * 1000;

export function claimOAuthAttempt(
  storage: Pick<Storage, "getItem" | "setItem">,
  now = Date.now(),
): boolean {
  const storedAttempt = storage.getItem(OAUTH_ATTEMPT_KEY);
  const startedAt = storedAttempt === null ? Number.NaN : Number(storedAttempt);
  if (Number.isFinite(startedAt) && now >= startedAt && now - startedAt < OAUTH_ATTEMPT_TTL_MS) return false;
  storage.setItem(OAUTH_ATTEMPT_KEY, String(now));
  return true;
}

export function clearOAuthAttempt(storage: Pick<Storage, "removeItem">): void {
  storage.removeItem(OAUTH_ATTEMPT_KEY);
}
