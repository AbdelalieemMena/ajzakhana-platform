import { TRPCError } from "@trpc/server";

export type QuranWirdMode = "surah" | "juz" | "hizb";
export type QuranReciter = "minshawi" | "husary" | "banna";

export const QURAN_RECITERS: Record<QuranReciter, { label: string; server: string; slug: string }> = {
  minshawi: { label: "محمد صديق المنشاوي", server: "https://server10.mp3quran.net/minsh/", slug: "minshawi" },
  husary: { label: "محمود خليل الحصري", server: "https://server13.mp3quran.net/husr/", slug: "husary" },
  banna: { label: "محمود علي البنا", server: "https://server8.mp3quran.net/bna/", slug: "banna" },
};

const API_BASE = "https://api.alquran.cloud/v1";
const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { expiresAt: number; value: QuranWirdResult }>();

export interface QuranWirdResult {
  mode: QuranWirdMode;
  targetNumber: number;
  reciter: QuranReciter;
  reciterLabel: string;
  title: string;
  subtitle: string;
  mushafUrl: string;
  ayahCount: number;
  surahs: Array<{ number: number; name: string; englishName: string }>;
  ayahs: Array<{ number: number; numberInSurah: number; text: string; surahNumber: number; surahName: string }>;
  audioTracks: Array<{ surahNumber: number; surahName: string; url: string }>;
  source: { text: string; audio: string };
}

type ApiAyah = {
  number: number;
  numberInSurah: number;
  text: string;
  surah?: { number: number; name: string; englishName: string };
};

type ApiPayload = {
  code: number;
  data: { number?: number; name?: string; englishName?: string; ayahs?: ApiAyah[]; surahs?: Record<string, unknown> };
};

async function requestJson(path: string): Promise<ApiPayload> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(`${API_BASE}${path}`, { signal: controller.signal, headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Quran upstream responded ${response.status}`);
    const payload = (await response.json()) as ApiPayload;
    if (payload.code !== 200 || !payload.data) throw new Error("Quran upstream returned an invalid payload");
    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

function mergeAyahs(batches: ApiPayload[]): ApiAyah[] {
  const byNumber = new Map<number, ApiAyah>();
  for (const batch of batches) {
    for (const ayah of batch.data.ayahs ?? []) byNumber.set(ayah.number, ayah);
  }
  return Array.from(byNumber.values()).sort((a, b) => a.number - b.number);
}

async function loadEdition(mode: QuranWirdMode, targetNumber: number, edition: string): Promise<ApiPayload[]> {
  if (mode === "surah") return [await requestJson(`/surah/${targetNumber}/${edition}`)];
  if (mode === "juz") return [await requestJson(`/juz/${targetNumber}/${edition}`)];
  const firstQuarter = (targetNumber - 1) * 4 + 1;
  return Promise.all(Array.from({ length: 4 }, (_, index) => requestJson(`/hizbQuarter/${firstQuarter + index}/${edition}`)));
}

function getRangeLabel(mode: QuranWirdMode, targetNumber: number) {
  if (mode === "surah") return `السورة رقم ${targetNumber}`;
  if (mode === "juz") return `الجزء رقم ${targetNumber}`;
  return `الحزب رقم ${targetNumber}`;
}

function getMushafUrl(mode: QuranWirdMode, targetNumber: number) {
  if (mode === "surah") return `https://quran.com/${targetNumber}`;
  if (mode === "juz") return `https://quran.com/juz/${targetNumber}`;
  return `https://quran.com/juz/${Math.ceil(targetNumber / 2)}`;
}

function validateTarget(mode: QuranWirdMode, targetNumber: number) {
  const max = mode === "surah" ? 114 : mode === "juz" ? 30 : 60;
  if (!Number.isInteger(targetNumber) || targetNumber < 1 || targetNumber > max) {
    throw new TRPCError({ code: "BAD_REQUEST", message: `رقم الورد يجب أن يكون بين 1 و${max}` });
  }
}

export async function getQuranWird(mode: QuranWirdMode, targetNumber: number, reciter: QuranReciter): Promise<QuranWirdResult> {
  validateTarget(mode, targetNumber);
  const selectedReciter = QURAN_RECITERS[reciter];
  if (!selectedReciter) throw new TRPCError({ code: "BAD_REQUEST", message: "القارئ غير متاح" });
  const cacheKey = `${mode}:${targetNumber}:${reciter}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  try {
    const textBatches = await loadEdition(mode, targetNumber, "quran-uthmani");
    const textAyahs = mergeAyahs(textBatches);
    const surahMap = new Map<number, { number: number; name: string; englishName: string }>();
    const ayahs = textAyahs.map((ayah) => {
      const surah = ayah.surah ?? { number: 0, name: "المصحف", englishName: "Quran" };
      surahMap.set(surah.number, surah);
      return { number: ayah.number, numberInSurah: ayah.numberInSurah, text: ayah.text.replace(/^\uFEFF/, ""), surahNumber: surah.number, surahName: surah.name };
    });
    const surahs = Array.from(surahMap.values()).sort((a, b) => a.number - b.number);
    const audioTracks = surahs.map((surah) => ({
      surahNumber: surah.number,
      surahName: surah.name,
      url: `${selectedReciter.server}${String(surah.number).padStart(3, "0")}.mp3`,
    }));
    const result: QuranWirdResult = {
      mode,
      targetNumber,
      reciter,
      reciterLabel: selectedReciter.label,
      title: mode === "surah" ? (textBatches[0].data.name ?? `السورة ${targetNumber}`) : getRangeLabel(mode, targetNumber),
      subtitle: `${getRangeLabel(mode, targetNumber)} · ${ayahs.length} آية · ${selectedReciter.label}`,
      mushafUrl: getMushafUrl(mode, targetNumber),
      ayahCount: ayahs.length,
      surahs,
      ayahs,
      audioTracks,
      source: { text: `${API_BASE}/${mode === "hizb" ? "hizbQuarter" : mode}/${targetNumber}/quran-uthmani`, audio: "https://www.mp3quran.net/ar/api" },
    };
    cache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, value: result });
    return result;
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({ code: "BAD_GATEWAY", message: "تعذر تحميل الورد القرآني الآن. حاول بعد قليل." });
  }
}

export function clearQuranCache() {
  cache.clear();
}
