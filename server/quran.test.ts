import { afterEach, describe, expect, it, vi } from "vitest";
import { getQuranWird, QURAN_RECITERS } from "./quran";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Quran wird service", () => {
  it("loads a surah and builds a working Al-Banna audio link", async () => {
    const fetchMock = vi.fn().mockImplementation(async (_input: string) => {
      return {
        ok: true,
        json: async () => ({
          code: 200,
          data: {
            number: 1,
            name: "سُورَةُ ٱلْفَاتِحَةِ",
            ayahs: [{ number: 1, numberInSurah: 1, text: "\uFEFFبِسْمِ ٱللَّهِ", surah: { number: 1, name: "سُورَةُ ٱلْفَاتِحَةِ", englishName: "Al-Faatiha" } }],
          },
        }),
      };
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await getQuranWird("surah", 1, "banna");

    expect(result.title).toBe("سُورَةُ ٱلْفَاتِحَةِ");
    expect(result.ayahs[0]?.text).toBe("بِسْمِ ٱللَّهِ");
    expect(result.audioTracks[0]?.url).toBe("https://server8.mp3quran.net/bna/001.mp3");
    expect(result.mushafUrl).toBe("https://quran.com/1");
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/surah/1/quran-uthmani"), expect.any(Object));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps all verified reciter servers pointed at the working MP3Quran paths", () => {
    expect(QURAN_RECITERS.minshawi.server).toBe("https://server10.mp3quran.net/minsh/");
    expect(QURAN_RECITERS.husary.server).toBe("https://server13.mp3quran.net/husr/");
    expect(QURAN_RECITERS.banna.server).toBe("https://server8.mp3quran.net/bna/");
  });

  it("maps an upstream failure to a safe BAD_GATEWAY response", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("upstream unavailable"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getQuranWird("surah", 2, "husary")).rejects.toMatchObject({ code: "BAD_GATEWAY", message: "تعذر تحميل الورد القرآني الآن. حاول بعد قليل." });
  });

  it("combines the four quarters of a hizb and validates the target range", async () => {
    const fetchMock = vi.fn().mockImplementation(async (input: string) => {
      const match = input.match(/hizbQuarter\/(\d+)/);
      const quarter = Number(match?.[1] ?? 1);
      return {
        ok: true,
        json: async () => ({ code: 200, data: { ayahs: [{ number: quarter, numberInSurah: quarter, text: `آية ${quarter}`, surah: { number: 1, name: "الفاتحة", englishName: "Al-Faatiha" } }] } }),
      };
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await getQuranWird("hizb", 1, "minshawi");

    expect(result.ayahCount).toBe(4);
    expect(result.ayahs.map((ayah) => ayah.number)).toEqual([1, 2, 3, 4]);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    await expect(getQuranWird("hizb", 61, "minshawi")).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
