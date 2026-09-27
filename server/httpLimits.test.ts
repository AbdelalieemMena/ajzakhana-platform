import { describe, expect, it } from "vitest";
import { consumeRateLimit, rateLimitScope, SECURITY_HEADERS } from "./httpLimits";

describe("rate limits and security headers", () => {
  it("rejects the next request after the max inside the window", () => {
    const first = consumeRateLimit(undefined, 1_000, 60_000, 2);
    const second = consumeRateLimit(first.bucket, 1_100, 60_000, 2);
    const third = consumeRateLimit(second.bucket, 1_200, 60_000, 2);
    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);
    const later = consumeRateLimit(third.bucket, 70_000, 60_000, 2);
    expect(later.allowed).toBe(true);
  });

  it("scopes auth and checkout routes and keeps security headers", () => {
    expect(rateLimitScope("/api/oauth/callback")).toBe("auth");
    expect(rateLimitScope("/api/cms/auth/login")).toBe("auth");
    expect(rateLimitScope("/api/auth/login")).toBe("auth");
    expect(rateLimitScope("/api/auth/register")).toBe("auth");
    expect(rateLimitScope("/api/trpc/business.checkout.submit")).toBe("checkout");
    expect(rateLimitScope("/api/trpc/product.today.get")).toBeNull();
    expect(SECURITY_HEADERS["X-Content-Type-Options"]).toBe("nosniff");
    expect(SECURITY_HEADERS["X-Frame-Options"]).toBe("DENY");
  });
});
