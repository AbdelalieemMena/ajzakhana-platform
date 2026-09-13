import { describe, expect, it } from "vitest";
import {
  ROOT_ADMIN_EMAIL,
  canAccessAdmin,
  isRootAdmin,
  resolvePersistedRole,
} from "../shared/rootAdmin";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function contextFor(user: Partial<NonNullable<TrpcContext["user"]>>): TrpcContext {
  const now = new Date();
  return {
    user: {
      id: 1,
      openId: "root-admin-test",
      email: ROOT_ADMIN_EMAIL,
      name: "Root",
      loginMethod: "test",
      role: "user",
      createdAt: now,
      updatedAt: now,
      lastSignedIn: now,
      ...user,
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("root admin", () => {
  it("treats abmena333@gmail.com as the only super admin email", () => {
    expect(isRootAdmin({ email: "ABMENA333@GMAIL.COM" })).toBe(true);
    expect(isRootAdmin({ email: " abmena333@gmail.com " })).toBe(true);
    expect(isRootAdmin({ email: "someone@example.com" })).toBe(false);
    expect(canAccessAdmin({ role: "user", email: ROOT_ADMIN_EMAIL })).toBe(true);
    expect(canAccessAdmin({ role: "admin", email: "staff@example.com" })).toBe(true);
    expect(canAccessAdmin({ role: "user", email: "staff@example.com" })).toBe(false);
  });

  it("persists admin for the root email even if a user role is requested", () => {
    expect(
      resolvePersistedRole({
        requestedRole: "user",
        email: "abmena333@gmail.com",
      })
    ).toBe("admin");
    expect(
      resolvePersistedRole({
        requestedRole: "user",
        email: "student@example.com",
        openId: "owner-1",
        ownerOpenId: "owner-1",
      })
    ).toBe("admin");
    expect(
      resolvePersistedRole({
        requestedRole: "user",
        email: "student@example.com",
      })
    ).toBe("user");
  });

  it("lets the root email through the admin gate before the role is stored", async () => {
    try {
      await appRouter.createCaller(contextFor({ role: "user", email: ROOT_ADMIN_EMAIL })).business.admin.overview();
    } catch (error) {
      expect(error).not.toMatchObject({ code: "FORBIDDEN" });
    }
  });
});
