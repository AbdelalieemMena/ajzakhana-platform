import { describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

vi.mock("./db", () => ({
  getAcademicProfile: vi.fn().mockResolvedValue(undefined),
  getNotificationPreference: vi.fn().mockResolvedValue(undefined),
  getUnreadReminderEvents: vi.fn().mockResolvedValue([]),
  markReminderEventSeen: vi.fn(),
  saveAcademicProfile: vi.fn(),
  saveNotificationPreference: vi.fn(),
}));

import { appRouter } from "./routers";

function createContext(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "new-user",
      email: "new@example.com",
      name: "New User",
      loginMethod: "google",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { headers: {}, protocol: "https" } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("empty user settings queries", () => {
  it("returns null instead of undefined when no academic profile exists", async () => {
    const result = await appRouter.createCaller(createContext()).profile.getAcademic();
    expect(result).toBeNull();
  });

  it("returns null instead of undefined when no notification preferences exist", async () => {
    const result = await appRouter.createCaller(createContext()).notifications.get();
    expect(result).toBeNull();
  });
});
