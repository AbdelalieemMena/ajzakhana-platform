import { vi, describe, it, expect } from "vitest";
import type { TrpcContext } from "./_core/context";

const socialDb = vi.hoisted(() => ({
  getUnreadRoomNotificationEvents: vi.fn().mockResolvedValue([{ id: 11, recipientId: 7, title: "بدأت جلسة الغرفة", content: "بدأت جلسة «مراجعة» لجميع أعضاء الغرفة." }]),
  markRoomNotificationEventSeen: vi.fn().mockResolvedValue(undefined),
  listAchievementShares: vi.fn().mockResolvedValue([]),
  upsertAchievementShare: vi.fn().mockResolvedValue({ achievementId: "first-session", visibility: "link", shareToken: "a".repeat(64) }),
  getPublicAchievementShare: vi.fn().mockResolvedValue({ achievementId: "first-session", title: "البداية المباركة", description: "أتممت أول جلسة مذاكرة.", visibility: "link", shareToken: "a".repeat(64), userName: "طالبة" }),
  isAchievementUnlocked: vi.fn().mockResolvedValue(true),
}));

vi.mock("./db", () => socialDb);
import { appRouter } from "./routers";

const context = (id = 7): TrpcContext => ({
  user: { id, openId: `social-${id}`, name: "User", email: "user@example.com", loginMethod: "google", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
  req: { headers: {}, protocol: "https" } as TrpcContext["req"],
  res: {} as TrpcContext["res"],
});

describe("collaboration and social contracts", () => {
  it("returns only the authenticated user's room notifications and marks them with that identity", async () => {
    const caller = appRouter.createCaller(context(7));
    const events = await caller.product.rooms.notifications();
    await caller.product.rooms.markNotificationSeen({ id: 11 });
    expect(events[0]).toMatchObject({ recipientId: 7 });
    expect(socialDb.getUnreadRoomNotificationEvents).toHaveBeenCalledWith(7);
    expect(socialDb.markRoomNotificationEventSeen).toHaveBeenCalledWith(7, 11);
  });

  it("scopes achievement-share mutations to the authenticated user", async () => {
    const caller = appRouter.createCaller(context(19));
    const result = await caller.product.profile.updateShare({ achievementId: "first-session", visibility: "link" });
    expect(result).toMatchObject({ visibility: "link", shareToken: "a".repeat(64) });
    expect(socialDb.isAchievementUnlocked).toHaveBeenCalledWith(19, "first-session");
    expect(socialDb.upsertAchievementShare).toHaveBeenCalledWith({ userId: 19, achievementId: "first-session", visibility: "link" });
  });

  it("exposes a public share only through the validated token procedure", async () => {
    const result = await appRouter.createCaller({ ...context(0), user: null }).product.profile.shared({ shareToken: "a".repeat(64) });
    expect(result).toMatchObject({ achievementId: "first-session", userName: "طالبة" });
    expect(socialDb.getPublicAchievementShare).toHaveBeenCalledWith("a".repeat(64));
  });
});
