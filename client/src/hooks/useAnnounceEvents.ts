import { useEffect, useRef } from "react";

// Announce each pending server event once, then mark it seen.
//
// The seen set lives at module level, keyed by channel. It used to be a ref in
// each listener, and every dashboard page renders its own layout, so the ref
// was reset on navigation and the still-cached events were toasted (and marked
// seen) again on every page change.
const announcedByChannel = new Map<string, Set<number>>();

export function useAnnounceEvents<E extends { id: number }>(
  channel: string,
  events: readonly E[] | undefined,
  announce: (event: E) => void,
  markSeen: (id: number) => void
) {
  // Latest callbacks without re-running the effect when a caller passes new
  // inline functions each render.
  const announceRef = useRef(announce);
  const markSeenRef = useRef(markSeen);
  announceRef.current = announce;
  markSeenRef.current = markSeen;

  useEffect(() => {
    if (!events?.length) return;
    let seen = announcedByChannel.get(channel);
    if (!seen) {
      seen = new Set();
      announcedByChannel.set(channel, seen);
    }
    for (const event of events) {
      if (seen.has(event.id)) continue;
      seen.add(event.id);
      try {
        announceRef.current(event);
      } finally {
        markSeenRef.current(event.id);
      }
    }
  }, [channel, events]);
}

// A system notification that cannot throw. Android Chrome rejects
// `new Notification()` with "Illegal constructor" and only allows
// ServiceWorkerRegistration.showNotification, so fall back to that.
export function showSystemNotification(title: string, body?: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    new Notification(title, { body });
  } catch {
    navigator.serviceWorker?.ready
      .then(registration => registration.showNotification(title, { body }))
      .catch(() => {
        /* no service worker: the in-app toast already told them */
      });
  }
}
