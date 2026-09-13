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

async function loadTimings(path: string, params: URLSearchParams) {
  params.set("method", "5");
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
