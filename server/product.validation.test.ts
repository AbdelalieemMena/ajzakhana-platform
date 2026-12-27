import { describe, expect, it } from "vitest";
import { academicExamInput, academicTermInput, canvasCardInput, dailyTaskInput, favoriteSourceInput, focusSessionInput, studyRoomInput, studyRoomSessionCreateInput, subjectInput, subjectItemInput, subjectItemTargetInput, unifiedSettingsInput, worshipInput } from "./product.validation";

describe("product feature validation", () => {
  it("accepts a daily task anchored to a prayer window", () => {
    expect(dailyTaskInput.safeParse({ dateKey: "2026-08-20", title: "مراجعة المحاضرة", prayerAnchor: "asr" }).success).toBe(true);
  });

  it("accepts a subject and a valid worship update", () => {
    expect(subjectInput.safeParse({ title: "علم الأدوية", color: "#371931" }).success).toBe(true);
    expect(worshipInput.safeParse({ dateKey: "2026-08-20", fajrDone: true, dhuhrDone: false, asrDone: false, maghribDone: false, ishaDone: false, wirdPages: 4 }).success).toBe(true);
  });

  it("accepts an academic term and rejects reversed or malformed dates", () => {
    expect(academicTermInput.safeParse({ title: "خريف 2026", startsAt: "2026-09-01", endsAt: "2027-01-15", isCurrent: true }).success).toBe(true);
    expect(academicTermInput.safeParse({ title: "فصل خاطئ", startsAt: "2027-01-15", endsAt: "2026-09-01", isCurrent: false }).success).toBe(false);
    expect(academicTermInput.safeParse({ title: "سنة خاطئة", startsAt: "0026-09-12", endsAt: "2027-01-15", isCurrent: false }).success).toBe(false);
    expect(academicExamInput.safeParse({ subjectId: 4, title: "امتحان تالف", scheduledFor: null }).success).toBe(false);
    expect(academicExamInput.safeParse({ subjectId: 4, title: "امتحان قديم", scheduledFor: "1970-01-01T00:00:00Z" }).success).toBe(false);
  });

  it("accepts university sources, exams, focus activities, and room types", () => {
    expect(favoriteSourceInput.safeParse({ name: "مرجع الشبكات", sourceType: "reference", url: "https://example.com/net" }).success).toBe(true);
    expect(academicExamInput.safeParse({ subjectId: 4, title: "اختبار منتصف الفصل", scheduledFor: "2026-10-15T10:00:00Z" }).success).toBe(true);
    expect(focusSessionInput.safeParse({ goal: "حل مسائل", durationMinutes: 30, activityType: "problem_set" }).success).toBe(true);
    expect(subjectItemInput.safeParse({ subjectId: 3, title: "محاضرة 1", itemType: "lecture", targetMinutes: 90 }).success).toBe(true);
    expect(subjectItemTargetInput.safeParse({ id: 9, targetMinutes: 150 }).success).toBe(true);
    expect(subjectItemTargetInput.safeParse({ id: 9, targetMinutes: 5 }).success).toBe(false);
    expect(studyRoomInput.safeParse({ title: "فريق التخرج", goal: "إنهاء النموذج الأولي", subjectId: 4, roomType: "capstone" }).success).toBe(true);
    expect(studyRoomSessionCreateInput.safeParse({ roomId: 2, goal: "مراجعة API", durationMinutes: 25, activityType: "project", meetingNotes: "نحتاج اختبار الصلاحيات" }).success).toBe(true);
  });

  it("rejects malformed favorite-source URLs and unsupported room types", () => {
    expect(favoriteSourceInput.safeParse({ name: "مصدر", sourceType: "reference", url: "not-a-url" }).success).toBe(false);
    expect(studyRoomInput.safeParse({ title: "غرفة", goal: "هدف", subjectId: 4, roomType: "social" }).success).toBe(false);
  });

  it("rejects an unsupported canvas color", () => {
    expect(canvasCardInput.safeParse({ title: "مشروع التخرج", cardType: "note", color: "blue" }).success).toBe(false);
  });

  it("accepts favorite Sheikh and podcast links and rejects malformed URLs", () => {
    const base = { theme: "light" as const, soundEnabled: true, soundVolume: 70, primaryColor: "#8e607c", timezone: "Africa/Cairo", quran: { mode: "surah" as const, targetNumber: 1, reciter: "minshawi" as const, openMushaf: true } };
    expect(unifiedSettingsInput.safeParse({ ...base, favoriteSheikhName: "شيخ مفضل", favoriteSheikhUrl: "https://example.com/sheikh", favoritePodcastName: "بودكاست", favoritePodcastUrl: "https://example.com/podcast" }).success).toBe(true);
    expect(unifiedSettingsInput.safeParse({ ...base, favoritePodcastUrl: "not-a-url" }).success).toBe(false);
  });
});
