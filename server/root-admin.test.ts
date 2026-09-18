import { describe, expect, it } from "vitest";
import {
  canAccessAdmin,
  isRootAdmin,
  ownerAdminEmail,
  resolvePersistedRole,
  rootAdminEmails,
} from "../shared/rootAdmin";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function contextFor(user: Partial<NonNullable<TrpcContext["user"]>>): TrpcContext {
  const now = new Date();
  return {
    user: {
      id: 1,
      openId: "root-admin-test",
      email: ownerAdminEmail(),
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

function withRoster(value: string, run: () => void) {
  const previous = process.env.ROOT_ADMIN_EMAILS;
  process.env.ROOT_ADMIN_EMAILS = value;
  try {
    run();
  } finally {
    if (previous === undefined) delete process.env.ROOT_ADMIN_EMAILS;
    else process.env.ROOT_ADMIN_EMAILS = previous;
  }
}

describe("root admin", () => {
  it("reads the roster from ROOT_ADMIN_EMAILS, case and space insensitive", () => {
    withRoster(" Owner@Example.COM , partner@example.com ", () => {
      expect(rootAdminEmails()).toEqual(["owner@example.com", "partner@example.com"]);
      expect(isRootAdmin({ email: "OWNER@EXAMPLE.COM" })).toBe(true);
      expect(isRootAdmin({ email: " partner@example.com " })).toBe(true);
      expect(isRootAdmin({ email: "someone@example.com" })).toBe(false);
    });
  });

  it("grants every address on the roster, and nobody else", () => {
    for (const email of rootAdminEmails()) {
      expect(isRootAdmin({ email })).toBe(true);
      expect(canAccessAdmin({ role: "user", email })).toBe(true);
    }
    expect(canAccessAdmin({ role: "admin", email: "staff@example.com" })).toBe(true);
    expect(canAccessAdmin({ role: "user", email: "staff@example.com" })).toBe(false);
  });

  it("never lets a blank or missing email satisfy the gate", () => {
    expect(isRootAdmin({ email: "" })).toBe(false);
    expect(isRootAdmin({ email: "   " })).toBe(false);
    expect(isRootAdmin({ email: null })).toBe(false);
    expect(isRootAdmin(null)).toBe(false);
    // The dangerous case: an unset roster must not turn "" into a super admin.
    withRoster("", () => {
      expect(rootAdminEmails()).toEqual([]);
      expect(ownerAdminEmail()).toBe("");
      expect(isRootAdmin({ email: "" })).toBe(false);
      expect(isRootAdmin({ email: "anyone@example.com" })).toBe(false);
      // A stored admin role still works, which is what keeps the client and
      // already-signed-in operators going when the variable is missing.
      expect(canAccessAdmin({ role: "admin", email: "staff@example.com" })).toBe(true);
    });
  });

  it("keeps the single-identity paths on the first roster entry", () => {
    // The studio password login and the loopback owner login sign in as one
    // fixed address, so it must track the roster's first entry.
    withRoster("first@example.com,second@example.com", () => {
      expect(ownerAdminEmail()).toBe("first@example.com");
    });
  });

  it("persists admin for every roster address even if a user role is requested", () => {
    for (const email of rootAdminEmails()) {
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
      await appRouter.createCaller(contextFor({ role: "user", email: ownerAdminEmail() })).business.admin.overview();
    } catch (error) {
      expect(error).not.toMatchObject({ code: "FORBIDDEN" });
    }
  });
});
