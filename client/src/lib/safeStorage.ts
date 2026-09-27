// Web Storage that never throws. Merely touching `window.localStorage` raises a
// SecurityError when the browser blocks site data (cookies off, some in-app
// browsers, sandboxed iframes), and quota errors surface on writes. Callers
// here only store conveniences — a theme, a dismissed banner, a sidebar width
// — so a failure reads as "nothing stored" and a write is simply dropped.

type StorageKind = "local" | "session";

function storage(kind: StorageKind): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readStorage(key: string, kind: StorageKind = "local"): string | null {
  try {
    return storage(kind)?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string, kind: StorageKind = "local") {
  try {
    storage(kind)?.setItem(key, value);
  } catch {
    // Blocked or full: the value just isn't remembered.
  }
}

export function removeStorage(key: string, kind: StorageKind = "local") {
  try {
    storage(kind)?.removeItem(key);
  } catch {
    // Nothing to do.
  }
}

export function canUseStorage(kind: StorageKind = "local") {
  return storage(kind) !== null;
}
