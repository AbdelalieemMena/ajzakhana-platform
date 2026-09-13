import { afterEach, describe, expect, it, vi } from "vitest";
import { findNextPrayer, formatPrayerRemaining, prayerRemainingMinutes } from "../client/src/components/PrayerSchedule";
import { getPrayerTimesByCity } from "./prayer";
import { nextTasbihCount } from "../client/src/components/Tasbih";

describe("prayer time service", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("calculates remaining time until the next prayer and wraps after midnight", () => {
    const before = new Date("2026-08-23T07:20:00Z");
    expect(prayerRemainingMinutes("12:58", "Africa/Cairo", before)).toBe(158);
    expect(formatPrayerRemaining(158)).toBe("بعد 2 س و38 د");
    const after = new Date("2026-08-23T22:00:00Z");
    expect(prayerRemainingMinutes("04:52", "Africa/Cairo", after)).toBeGreaterThan(0);
  });

  it("selects Fajr when it is the first upcoming prayer and wraps to next-day Fajr after Isha", () => {
    const timings = [{ key: "Fajr", label: "الفجر", time: "04:52" }, { key: "Dhuhr", label: "الظهر", time: "12:58" }, { key: "Isha", label: "العشاء", time: "20:53" }];
    expect(findNextPrayer(timings, "Africa/Cairo", new Date("2026-08-23T00:30:00Z"))?.key).toBe("Fajr");
    expect(findNextPrayer(timings, "Africa/Cairo", new Date("2026-08-23T17:30:00Z"))?.key).toBe("Isha");
    expect(findNextPrayer(timings, "Africa/Cairo", new Date("2026-08-23T18:30:00Z"))?.key).toBe("Fajr");
  });

  it("caps tasbih count at the selected target", () => {
    expect(nextTasbihCount(0, 33)).toBe(1);
    expect(nextTasbihCount(32, 33)).toBe(33);
    expect(nextTasbihCount(33, 33)).toBe(33);
  });

  it("loads city timings and keeps the five tracked prayers", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: { timings: { Fajr: "04:52 (+03)", Dhuhr: "12:58", Asr: "16:35", Maghrib: "19:31", Isha: "20:53", Sunrise: "06:25" }, meta: { timezone: "Africa/Cairo", method: { name: "Egyptian General Authority" } } } }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const result = await getPrayerTimesByCity("القاهرة", "مصر");
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("timingsByCity?city=Cairo&country=Egypt&method=5"), expect.any(Object));
    expect(result.location).toBe("القاهرة، مصر");
    expect(result.timings).toEqual([{ key: "Fajr", label: "الفجر", time: "04:52" }, { key: "Dhuhr", label: "الظهر", time: "12:58" }, { key: "Asr", label: "العصر", time: "16:35" }, { key: "Maghrib", label: "المغرب", time: "19:31" }, { key: "Isha", label: "العشاء", time: "20:53" }]);
  });
});
