export type OfflineTask = {
  id: number;
  userId: number;
  title: string;
  dateKey: string;
  prayerAnchor: string;
  isDone: boolean;
  createdAt: string;
};

export type OfflineTodaySnapshot = {
  userId: number;
  dateKey: string;
  tasks: OfflineTask[];
  worship: Record<string, unknown>;
  savedAt: string;
};

export type OfflineOperation = {
  id: string;
  userId: number;
  kind: "add-task" | "toggle-task" | "save-worship";
  input: Record<string, unknown>;
  queuedAt: string;
};

const snapshotKey = (userId: number, dateKey: string) => `ajzakhana:offline:today:${userId}:${dateKey}`;
const quranKey = (userId: number) => `ajzakhana:offline:quran:${userId}`;
const operationsKey = (userId: number) => `ajzakhana:offline:operations:${userId}`;

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readJson<T>(key: string, fallback: T): T {
  if (!canUseStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (!canUseStorage()) return;
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota/private mode */ }
}

export function readTodaySnapshot(userId: number, dateKey: string) {
  return readJson<OfflineTodaySnapshot | null>(snapshotKey(userId, dateKey), null);
}

export function saveTodaySnapshot(snapshot: OfflineTodaySnapshot) {
  writeJson(snapshotKey(snapshot.userId, snapshot.dateKey), snapshot);
}

export function readQuranSnapshot<T>(userId: number) {
  const stored = readJson<{ savedAt?: string; value?: T } | T | null>(quranKey(userId), null);
  if (stored && typeof stored === "object" && "value" in stored) return stored.value ?? null;
  return stored as T | null;
}

export function saveQuranSnapshot(userId: number, value: unknown) {
  writeJson(quranKey(userId), { savedAt: new Date().toISOString(), value });
}

export function readQueuedOperations(userId: number) {
  return readJson<OfflineOperation[]>(operationsKey(userId), []);
}

export function queueOfflineOperation(operation: Omit<OfflineOperation, "id" | "queuedAt">) {
  const operations = readQueuedOperations(operation.userId);
  operations.push({ ...operation, id: crypto.randomUUID(), queuedAt: new Date().toISOString() });
  writeJson(operationsKey(operation.userId), operations);
  return operations.length;
}

export function removeQueuedOperation(userId: number, operationId: string) {
  writeJson(operationsKey(userId), readQueuedOperations(userId).filter((operation) => operation.id !== operationId));
}

export function clearQueuedOperations(userId: number) {
  writeJson(operationsKey(userId), []);
}

export function applyOfflineWorshipSnapshot(snapshot: OfflineTodaySnapshot | null, worship: Record<string, unknown>) {
  if (!snapshot) return null;
  return { ...snapshot, worship, savedAt: new Date().toISOString() };
}

export function queuedToggleForCreatedTask(input: Record<string, unknown>, createdTaskId: number | null | undefined, snapshot: OfflineTodaySnapshot | null) {
  if (!createdTaskId || !snapshot) return null;
  const clientId = Number(input.clientId ?? 0);
  const localTask = snapshot.tasks.find((task) => task.id === clientId);
  return localTask?.isDone ? { id: createdTaskId } : null;
}

export function hasQueuedOperations(userId: number) {
  return readQueuedOperations(userId).length > 0;
}
