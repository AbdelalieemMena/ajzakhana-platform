// One alert model for both bells. The admin watches the pending queue, the
// student watches their own order and grant; both surfaces poll the same way
// and dedupe by a stable id, so a status change produces an id the client has
// never seen and a re-render does not re-announce anything.
//
// In-app only, by design: this is a poll while a tab is open, never a push.
// NFR-CST-01 rules out a notification provider, so if nobody is looking at the
// screen, nobody is told — that is the accepted trade-off for zero cost.

// NFR-PRF-03: nothing polls faster than this.
export const ALERT_POLL_FLOOR_MS = 10_000;
export const ALERT_POLL_INTERVAL_MS = ALERT_POLL_FLOOR_MS;

export const ALERT_SOUND_URL = "/sounds/alert.wav";

export type AlertScope = "admin" | "student";

export type AlertItem = {
  id: string;
  title: string;
  detail: string;
  at: string;
};

export function respectsPollFloor(intervalMs: number) {
  return intervalMs >= ALERT_POLL_FLOOR_MS;
}

export function unseenAlerts(items: AlertItem[], seenIds: readonly string[]) {
  const seen = new Set(seenIds);
  return items.filter((item) => !seen.has(item.id));
}

// Keeps the stored list from growing without end while never dropping an id
// that is still live in `items` — dropping one would re-announce it.
export function mergeSeen(seenIds: readonly string[], items: AlertItem[], limit = 200) {
  const live = items.map((item) => item.id);
  const merged = [...live, ...seenIds.filter((id) => !live.includes(id))];
  return merged.slice(0, limit);
}

export function alertStorageKey(scope: AlertScope, userId: number | string, kind: "seen" | "muted") {
  return `ajzakhana-alert-${kind}-${scope}-${userId}`;
}
