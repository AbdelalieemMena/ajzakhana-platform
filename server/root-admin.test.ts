import { describe, expect, it } from "vitest";
import {
  ROOT_ADMIN_EMAIL,
  ROOT_ADMIN_EMAILS,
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
  it("treats both owner emails as super admins, and nobody else", () => {
    expect(isRootAdmin({ email: "ABMENA333@GMAIL.COM" })).toBe(true);
    expect(isRootAdmin({ email: " abmena333@gmail.com " })).toBe(true);
    expect(isRootAdmin({ email: "MennaAbdelmohsen3684@Gmail.com" })).toBe(true);
    expect(isRootAdmin({ email: " mennaabdelmohsen3684@gmail.com " })).toBe(true);
    expect(isRootAdmin({ email: "someone@example.com" })).toBe(false);
    // An empty or missing email must never satisfy the gate.
    expect(isRootAdmin({ email: "" })).toBe(false);
    expect(isRootAdmin({ email: null })).toBe(false);
    expect(isRootAdmin(null)).toBe(false);
    for (const email of ROOT_ADMIN_EMAILS) {
      expect(canAccessAdmin({ role: "user", email })).toBe(true);
    }
    expect(canAccessAdmin({ role: "admin", email: "staff@example.com" })).toBe(true);
    expect(canAccessAdmin({ role: "user", email: "staff@example.com" })).toBe(false);
  });

  it("keeps the single-identity paths on the owner address", () => {
    // The CMS password login and the loopback owner login both sign in as one
    // fixed address, so adding a second super admin must not move it.
    expect(ROOT_ADMIN_EMAIL).toBe("abmena333@gmail.com");
    expect(ROOT_ADMIN_EMAILS[0]).toBe(ROOT_ADMIN_EMAIL);
  });

  it("persists admin for either owner email even if a user role is requested", () => {
    for (const email of ROOT_ADMIN_EMAILS) {
      expect(resolvePersistedRole({ requestedRole: "user", email })).toBe("admin");
    }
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
