import { beforeEach, describe, expect, it } from "vitest";

const storage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
  clear: () => storage.clear(),
};
Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage: localStorageMock } });

const offline = await import("../client/src/lib/offline");

describe("offline local persistence", () => {
  beforeEach(() => storage.clear());

  it("stores a user-scoped today snapshot", () => {
    const snapshot = { userId: 42, dateKey: "2026-08-23", tasks: [], worship: { wirdPages: 2 }, savedAt: "2026-08-23T10:00:00.000Z" };
    offline.saveTodaySnapshot(snapshot);
    expect(offline.readTodaySnapshot(42, "2026-08-23")).toEqual(snapshot);
    expect(offline.readTodaySnapshot(7, "2026-08-23")).toBeNull();
  });

  it("round-trips the Quran snapshot payload without its storage wrapper", () => {
    const wird = { title: "الفاتحة", ayahCount: 7, audioTracks: [] };
    offline.saveQuranSnapshot(42, wird);
    expect(offline.readQuranSnapshot(42)).toEqual(wird);
  });

  it("updates and flushes a queued worship snapshot operation", () => {
    const snapshot = { userId: 42, dateKey: "2026-08-23", tasks: [], worship: { fajrDone: false, wirdPages: 0 }, savedAt: "2026-08-23T10:00:00.000Z" };
    const updated = offline.applyOfflineWorshipSnapshot(snapshot, { dateKey: "2026-08-23", fajrDone: true, wirdPages: 3 });
    expect(updated?.worship).toMatchObject({ fajrDone: true, wirdPages: 3 });
    offline.queueOfflineOperation({ userId: 42, kind: "save-worship", input: { dateKey: "2026-08-23", fajrDone: true, wirdPages: 3 } });
    expect(offline.readQueuedOperations(42)[0]?.kind).toBe("save-worship");
    const operationId = offline.readQueuedOperations(42)[0]?.id;
    if (operationId) offline.removeQueuedOperation(42, operationId);
    expect(offline.hasQueuedOperations(42)).toBe(false);
  });

  it("maps a completed local task to a server toggle during reconciliation", () => {
    const snapshot = { userId: 42, dateKey: "2026-08-23", tasks: [{ id: -10, userId: 42, title: "مهمة مؤجلة", dateKey: "2026-08-23", prayerAnchor: "anytime", isDone: true, createdAt: "2026-08-23T10:00:00.000Z" }], worship: {}, savedAt: "2026-08-23T10:00:00.000Z" };
    expect(offline.queuedToggleForCreatedTask({ clientId: -10 }, 88, snapshot)).toEqual({ id: 88 });
    expect(offline.queuedToggleForCreatedTask({ clientId: -10 }, 88, { ...snapshot, tasks: [{ ...snapshot.tasks[0], isDone: false }] })).toBeNull();
  });

  it("queues and removes task operations for the same user", () => {
    const size = offline.queueOfflineOperation({ userId: 42, kind: "toggle-task", input: { id: 9 } });
    expect(size).toBe(1);
    expect(offline.hasQueuedOperations(42)).toBe(true);
    const [operation] = offline.readQueuedOperations(42);
    expect(operation.input).toEqual({ id: 9 });
    offline.removeQueuedOperation(42, operation.id);
    expect(offline.hasQueuedOperations(42)).toBe(false);
  });
});
