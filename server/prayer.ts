import { cairoDateKey } from "../shared/roomCohort.js";

type AladhanPayload = {
  data?: {
    timings?: Record<string, string>;
    meta?: { timezone?: string; method?: { name?: string } };
  };
};

const prayerKeys = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
const prayerLabels: Record<(typeof prayerKeys)[number], string> = {
  Fajr: "الفجر",
  Dhuhr: "الظهر",
  Asr: "العصر",
  Maghrib: "المغرب",
  Isha: "العشاء",
};

const locationAliases: Record<string, string> = {
  "القاهرة": "Cairo",
  "الجيزة": "Giza",
  "الإسكندرية": "Alexandria",
  "مصر": "Egypt",
  "السعودية": "Saudi Arabia",
  "الرياض": "Riyadh",
  "جدة": "Jeddah",
  "مكة": "Makkah",
  "المدينة": "Madinah",
  "الإمارات": "United Arab Emirates",
  "دبي": "Dubai",
};

function normalizedLocation(value: string) { return locationAliases[value.trim()] ?? value.trim(); }

function cleanTime(value: string | undefined) {
  return (value ?? "").match(/\d{1,2}:\d{2}/)?.[0] ?? "";
}

// Timings change once a day, and every page that shows them used to call
// aladhan.com again. Cached per request and per Cairo day, so the key rolls over
// at midnight whatever the TTL says; the TTL only bounds how long a bad answer
// could stick. Expired entries are dropped as new ones arrive.
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 500;
type Timings = Awaited<ReturnType<typeof fetchTimings>>;
const cache = new Map<string, { expiresAt: number; value: Timings }>();

async function loadTimings(path: string, params: URLSearchParams) {
  params.set("method", "5");
  const cacheKey = `${cairoDateKey()}:${path}?${params}`;
  const now = Date.now();
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > now) return cached.value;
  const value = await fetchTimings(path, params);
  cache.forEach((entry, key) => {
    if (entry.expiresAt <= now) cache.delete(key);
  });
  if (cache.size >= CACHE_MAX_ENTRIES) cache.clear();
  cache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, value });
  return value;
}

export function clearPrayerCache() {
  cache.clear();
}

async function fetchTimings(path: string, params: URLSearchParams) {
  const response = await fetch(`https://api.aladhan.com/v1/${path}?${params}`, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`Prayer time service failed: ${response.status}`);
  const payload = await response.json() as AladhanPayload;
  const raw = payload.data?.timings ?? {};
  const timings = prayerKeys.map((key) => ({ key, label: prayerLabels[key], time: cleanTime(raw[key]) })).filter((entry) => entry.time);
  return { timings, timezone: payload.data?.meta?.timezone ?? null, method: payload.data?.meta?.method?.name ?? null };
}

export async function getPrayerTimesByCity(city: string, country: string) {
  const params = new URLSearchParams({ city: normalizedLocation(city), country: normalizedLocation(country) });
  const data = await loadTimings("timingsByCity", params);
  return { ...data, location: `${city}، ${country}` };
}

export async function getPrayerTimesByCoordinates(latitude: number, longitude: number) {
  const params = new URLSearchParams({ latitude: String(latitude), longitude: String(longitude) });
  const data = await loadTimings("timings", params);
  return { ...data, location: "موقعك الحالي" };
}
