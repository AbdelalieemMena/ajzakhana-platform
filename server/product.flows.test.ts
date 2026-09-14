import { describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const productDb = vi.hoisted(() => ({
  addDailyTask: vi.fn(),
  chooseRestActivity: vi.fn(),
  createCanvasCard: vi.fn(),
  createSubject: vi.fn(),
  createSubjectItem: vi.fn(),
  updateSubjectItemTarget: vi.fn(),
  deleteCanvasCard: vi.fn(),
  getRecentRestActivities: vi.fn().mockResolvedValue([]),
  getTodayData: vi.fn().mockResolvedValue({ tasks: [], worship: {}, sessions: [] }),
  listCanvasCards: vi.fn().mockResolvedValue([]),
  listSubjects: vi.fn().mockResolvedValue([]),
  moveCanvasCard: vi.fn(),
  recordFocusSession: vi.fn(),
  resumeRoomSession: vi.fn(),
  saveWorship: vi.fn(),
  toggleDailyTask: vi.fn(),
  toggleSubjectItem: vi.fn(),
  getProfileSummary: vi.fn().mockResolvedValue({ totals: {}, recentSessions: [], achievements: [] }),
  listAcademicTerms: vi.fn().mockResolvedValue([]),
  createAcademicTerm: vi.fn(),
  listAcademicExams: vi.fn().mockResolvedValue([]),
  createAcademicExam: vi.fn(),
  toggleAcademicExam: vi.fn(),
  listFavoriteSources: vi.fn().mockResolvedValue([]),
  createFavoriteSource: vi.fn(),
  deleteFavoriteSource: vi.fn(),
  openFavoriteSource: vi.fn(),
  createStudyRoomGoal: vi.fn(),
  toggleStudyRoomGoal: vi.fn(),
  createRoomSession: vi.fn(),
  saveRoomBoardPage: vi.fn(),
  appendRoomSessionToBoard: vi.fn(),
  createRoomBoardPage: vi.fn(),
}));

vi.mock("./product.db", () => productDb);
vi.mock("./business.db", async importOriginal => {
  const actual = await importOriginal<typeof import("./business.db")>();
  return {
    ...actual,
    userHasRoomAccess: vi.fn().mockResolvedValue(true),
    getRoomAccessSnapshot: vi.fn().mockResolvedValue({
      allowed: true,
      reason: "grace",
      grace: true,
      expiresAt: new Date("2026-11-01"),
      source: null,
      label: "الغرف مفتوحة حتى 1 نوفمبر",
    }),
  };
});
import { appRouter } from "./routers";

const context = (): TrpcContext => ({
  user: { id: 7, openId: "product-user", name: "User", email: "user@example.com", loginMethod: "google", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
  req: { headers: {}, protocol: "https" } as TrpcContext["req"],
  res: {} as TrpcContext["res"],
});

describe("product feature flows", () => {
  it("routes the daily loop actions to the authenticated user", async () => {
    const caller = appRouter.createCaller(context());
    await caller.product.today.addTask({ dateKey: "2026-08-20", title: "تلخيص المحاضرة", prayerAnchor: "asr" });
    await caller.product.today.toggleTask({ id: 5 });
    await caller.product.today.saveWorship({ dateKey: "2026-08-20", fajrDone: true, dhuhrDone: false, asrDone: false, maghribDone: false, ishaDone: false, wirdPages: 2 });
    await caller.product.today.addFocus({ subjectId: 3, subjectItemId: 9, goal: "تلخيص محاضرة", durationMinutes: 50 });
    expect(productDb.addDailyTask).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, title: "تلخيص المحاضرة" }));
    expect(productDb.toggleDailyTask).toHaveBeenCalledWith(7, 5);
    expect(productDb.saveWorship).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, wirdPages: 2 }));
    expect(productDb.recordFocusSession).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, subjectId: 3, subjectItemId: 9 }));
  });

  it("routes study, rest, and canvas actions to the authenticated user", async () => {
    const caller = appRouter.createCaller(context());
    await caller.product.study.addSubject({ title: "علم الأدوية", color: "#371931" });
    await caller.product.study.addItem({ subjectId: 3, title: "محاضرة 1", itemType: "lecture", scheduledFor: null });
    await caller.product.study.toggleItem({ id: 9 });
    await caller.product.rest.choose({ activityKey: "walk" });
    await caller.product.canvas.add({ title: "خطة الأسبوع", content: "ثلاث جلسات", cardType: "note", color: "cream" });
    await caller.product.canvas.add({ title: "مشروع نظم التشغيل", content: "☐ قراءة فصل إدارة الذاكرة\\n☐ تنفيذ تجربة جدولة العمليات\\n☐ رفع التقرير على Git", cardType: "goal", color: "sage" });
    await caller.product.canvas.add({ title: "مرجع الشبكات", content: "https://example.com/networking", cardType: "link", color: "plum" });
    await caller.product.canvas.reorder({ id: 2, direction: "down" });
    await caller.product.canvas.remove({ id: 2 });
    expect(productDb.createSubject).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, title: "علم الأدوية" }));
    expect(productDb.createSubjectItem).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, subjectId: 3 }));
    await caller.product.study.updateItemTarget({ id: 9, targetMinutes: 90 });
    expect(productDb.updateSubjectItemTarget).toHaveBeenCalledWith(7, 9, 90);
    expect(productDb.toggleSubjectItem).toHaveBeenCalledWith(7, 9);
    expect(productDb.chooseRestActivity).toHaveBeenCalledWith(7, "walk");
    expect(productDb.createCanvasCard).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, title: "خطة الأسبوع" }));
    expect(productDb.createCanvasCard).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, title: "مشروع نظم التشغيل", cardType: "goal", color: "sage" }));
    expect(productDb.createCanvasCard).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, title: "مرجع الشبكات", cardType: "link", color: "plum" }));
    expect(productDb.moveCanvasCard).toHaveBeenCalledWith(7, 2, "down");
    expect(productDb.deleteCanvasCard).toHaveBeenCalledWith(7, 2);
  });

  it("routes academic planning and favorite source actions to the authenticated user", async () => {
    const caller = appRouter.createCaller(context());
    await caller.product.academic.addTerm({ title: "خريف 2026", startsAt: new Date("2026-09-01"), endsAt: new Date("2027-01-15"), isCurrent: true });
    await caller.product.academic.addExam({ subjectId: 3, title: "اختبار الشبكات", scheduledFor: new Date("2026-10-15T10:00:00Z"), notes: "الفصول 1-3" });
    await caller.product.sources.add({ name: "مرجع المشروع", sourceType: "reference", url: "https://example.com/project", subjectId: 3 });
    await caller.product.sources.open({ id: 12 });
    expect(productDb.createAcademicTerm).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, title: "خريف 2026" }));
    expect(productDb.createAcademicExam).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, subjectId: 3 }));
    expect(productDb.createFavoriteSource).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, name: "مرجع المشروع" }));
    expect(productDb.openFavoriteSource).toHaveBeenCalledWith(7, 12);
  });

  it("routes room goals and project session metadata to the authenticated user", async () => {
    const caller = appRouter.createCaller(context());
    await caller.product.rooms.addGoal({ roomId: 4, title: "إنهاء مخطط قاعدة البيانات" });
    await caller.product.rooms.toggleGoal({ roomId: 4, goalId: 17 });
    await caller.product.rooms.createSession({ roomId: 4, goal: "تنفيذ الواجهة", activityType: "project", meetingNotes: "سنراجع الـ API في الجلسة القادمة", durationMinutes: 30 });
    expect(productDb.createStudyRoomGoal).toHaveBeenCalledWith({ userId: 7, roomId: 4, title: "إنهاء مخطط قاعدة البيانات" });
    expect(productDb.toggleStudyRoomGoal).toHaveBeenCalledWith(7, 4, 17);
    expect(productDb.createRoomSession).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, activityType: "project", meetingNotes: "سنراجع الـ API في الجلسة القادمة" }));
    await caller.product.rooms.savePage({ roomId: 4, pageId: 1, blocks: [{ type: "heading", text: "محضر" }] });
    await caller.product.rooms.appendSession({ roomId: 4, pageId: 1, sessionId: 21 });
    await caller.product.rooms.addPage({ roomId: 4, template: "exam_week" });
    await caller.product.rooms.addPage({ roomId: 4, template: "capstone" });
    expect(productDb.saveRoomBoardPage).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, roomId: 4, pageId: 1 }));
    expect(productDb.appendRoomSessionToBoard).toHaveBeenCalledWith({ userId: 7, roomId: 4, pageId: 1, sessionId: 21 });
    expect(productDb.createRoomBoardPage).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, roomId: 4, template: "exam_week" }));
    expect(productDb.createRoomBoardPage).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, roomId: 4, template: "capstone" }));
  });

  it("routes room-session resume and profile summary to the authenticated user", async () => {
    const caller = appRouter.createCaller(context());
    await caller.product.rooms.resumeSession({ roomId: 4, sessionId: 12 });
    await caller.product.profile.summary();
    expect(productDb.resumeRoomSession).toHaveBeenCalledWith(7, 4, 12);
    expect(productDb.getProfileSummary).toHaveBeenCalledWith(7);
  });

  it("keeps linked session details in the material-map query output", async () => {
    productDb.listSubjects.mockResolvedValueOnce([{ id: 3, title: "علم الأدوية", sessions: [{ id: 11, goal: "تلخيص المحاضرة", durationMinutes: 50, studyItemTitle: "محاضرة 1" }] }]);
    const result = await appRouter.createCaller(context()).product.study.list();
    expect(result[0]?.sessions[0]).toMatchObject({ goal: "تلخيص المحاضرة", durationMinutes: 50, studyItemTitle: "محاضرة 1" });
  });

  it("returns a signed-in user's day loop and weekly study events for live product screens", async () => {
    productDb.getTodayData.mockResolvedValueOnce({
      tasks: [{ id: 1, title: "مراجعة المحاضرة", prayerAnchor: "dhuhr", isDone: false }],
      worship: { dateKey: "2026-08-20", fajrDone: true, dhuhrDone: false, asrDone: false, maghribDone: false, ishaDone: false, wirdPages: 2 },
      sessions: [{ id: 12, goal: "تلخيص محاضرة", durationMinutes: 25 }],
    });
    productDb.listSubjects.mockResolvedValueOnce([{ id: 3, title: "علم الأدوية", color: "#371931", items: [{ id: 9, title: "اختبار الوحدة", itemType: "exam", scheduledFor: new Date("2026-08-22T12:00:00") }], sessions: [] }]);
    const caller = appRouter.createCaller(context());
    const [day, subjects] = await Promise.all([caller.product.today.get({ dateKey: "2026-08-20" }), caller.product.study.list()]);
    expect(day).toMatchObject({ tasks: [{ title: "مراجعة المحاضرة" }], worship: { wirdPages: 2 }, sessions: [{ durationMinutes: 25 }] });
    expect(subjects[0]).toMatchObject({ title: "علم الأدوية", items: [{ title: "اختبار الوحدة", itemType: "exam" }] });
  });
});
