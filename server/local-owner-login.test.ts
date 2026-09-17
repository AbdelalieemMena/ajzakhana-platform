import { describe, expect, it } from "vitest";
import { getSessionCookieOptions } from "./_core/cookies";
import { isLoopbackAddress, localOwnerLoginEnabled, safeNextPath } from "./_core/localOwnerLogin";
import { rateLimitScope } from "./httpLimits";

describe("local owner login", () => {
  it("is only enabled when OAuth is missing outside production", () => {
    expect(localOwnerLoginEnabled("development", "")).toBe(true);
    expect(localOwnerLoginEnabled("test", "")).toBe(true);
    expect(localOwnerLoginEnabled("production", "")).toBe(false);
    expect(localOwnerLoginEnabled("development", "https://oauth.example")).toBe(false);
  });

  it("keeps redirects inside the app", () => {
    expect(safeNextPath("/admin")).toBe("/admin");
    expect(safeNextPath("/today")).toBe("/today");
    expect(safeNextPath("https://evil.example")).toBe("/today");
    expect(safeNextPath("//evil.example")).toBe("/today");
    expect(safeNextPath("\\evil")).toBe("/today");
  });

  it("uses lax cookies on local HTTP and rates the login as auth", () => {
    const local = getSessionCookieOptions({
      protocol: "http",
      hostname: "localhost",
      headers: {},
    } as never);
    expect(local).toMatchObject({ sameSite: "lax", secure: false, httpOnly: true, path: "/" });
    const live = getSessionCookieOptions({
      protocol: "https",
      hostname: "ajzakhana-platform.vercel.app",
      headers: {},
    } as never);
    expect(live).toMatchObject({ sameSite: "none", secure: true });
    expect(rateLimitScope("/api/dev/owner-login?next=/admin")).toBe("auth");
  });

  it("rejects spoofed Host localhost from a public IP", () => {
    expect(isLoopbackAddress("127.0.0.1")).toBe(true);
    expect(isLoopbackAddress("::ffff:127.0.0.1")).toBe(true);
    expect(isLoopbackAddress("203.0.113.10")).toBe(false);
  });
});
