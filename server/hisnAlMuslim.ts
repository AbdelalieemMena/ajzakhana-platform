const HISN_API_BASE = "https://www.hisnmuslim.com/api/ar";

export type HisnItem = {
  id: number;
  text: string;
  repeat: number;
  audioUrl: string | null;
};

export type HisnChapter = {
  id: number;
  title: string;
  items: HisnItem[];
};

// The upstream API exposes numeric JSON endpoints. Keep labels here so the UI
// remains usable even though the response itself is keyed by an Arabic title.
export const HISN_CHAPTERS = [
  [1, "أذكار الاستيقاظ من النوم"],
  [2, "دعاء لبس الثوب"],
  [3, "دعاء لبس الثوب الجديد"],
  [4, "الدعاء لمن لبس ثوبًا جديدًا"],
  [5, "ما يقول إذا وضع ثوبه"],
  [6, "دعاء دخول الخلاء"],
  [7, "دعاء الخروج من الخلاء"],
  [8, "الذكر قبل الوضوء وبعده"],
  [9, "الذكر عند الخروج من المنزل"],
  [10, "الذكر عند دخول المنزل"],
  [11, "أذكار الصباح والمساء"],
  [12, "أذكار النوم"],
  [13, "الدعاء إذا تقلب في الليل"],
  [14, "دعاء الفزع في النوم"],
  [15, "أذكار الصلاة"],
  [16, "دعاء الاستخارة"],
  [17, "أذكار الهم والحزن"],
  [18, "أذكار الكرب"],
  [19, "دعاء قضاء الدين"],
  [20, "الدعاء عند الطعام والشراب"],
  [21, "دعاء السفر"],
  [22, "دعاء دخول السوق"],
  [23, "دعاء الغضب"],
  [24, "دعاء من أصابه شك في الإيمان"],
  [25, "الدعاء عند نزول المطر"],
  [26, "الدعاء عند سماع الرعد"],
  [27, "أذكار الصباح والمساء"],
  [28, "الدعاء عند المرض والعيادة"],
  [29, "التعزية والدعاء للميت"],
  [30, "الدعاء عند الريح"],
] as const;

const requestCache = new Map<number, { expiresAt: number; chapter: HisnChapter }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

function normalizePayload(chapterId: number, fallbackTitle: string, payload: unknown): HisnChapter {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Invalid Hisn Al-Muslim response");
  }
  const entries = Object.entries(payload as Record<string, unknown>);
  const [upstreamTitle, rawItems] = entries[0] ?? [fallbackTitle, []];
  if (!Array.isArray(rawItems)) throw new Error("Invalid Hisn Al-Muslim chapter items");

  const items = rawItems.flatMap((raw): HisnItem[] => {
    if (!raw || typeof raw !== "object") return [];
    const record = raw as Record<string, unknown>;
    const id = Number(record.ID);
    const text = typeof record.ARABIC_TEXT === "string" ? record.ARABIC_TEXT.trim() : "";
    if (!Number.isFinite(id) || !text) return [];
    return [{
      id,
      text,
      repeat: Math.max(1, Number(record.REPEAT) || 1),
      audioUrl: typeof record.AUDIO === "string" ? record.AUDIO.replace(/^http:\/\//, "https://") : null,
    }];
  });

  return { id: chapterId, title: upstreamTitle || fallbackTitle, items };
}

export async function getHisnChapter(chapterId: number): Promise<HisnChapter> {
  const cached = requestCache.get(chapterId);
  if (cached && cached.expiresAt > Date.now()) return cached.chapter;
  const fallbackTitle = HISN_CHAPTERS.find(([id]) => id === chapterId)?.[1] ?? "حصن المسلم";
  const response = await fetch(`${HISN_API_BASE}/${chapterId}.json`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Hisn Al-Muslim API returned ${response.status}`);
  const chapter = normalizePayload(chapterId, fallbackTitle, await response.json());
  requestCache.set(chapterId, { expiresAt: Date.now() + CACHE_TTL_MS, chapter });
  return chapter;
}

export function listHisnChapters() {
  return HISN_CHAPTERS.map(([id, title]) => ({ id, title }));
}
