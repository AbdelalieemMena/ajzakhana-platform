// The button behind "ابدأ يومك".
//
// It used to hand the visitor to an external OAuth provider, and when that was
// unconfigured it sent them to a development-only route that answers 404 in
// production — a dead end with no way back. Sign-in is a page in this app now,
// so the button has somewhere to go that cannot be unconfigured.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Win = { location: { origin: string; href: string; pathname: string } };

const ORIGIN = "https://ajzakhana-platform.vercel.app";

function setLocation(pathname: string) {
  (globalThis as unknown as { window: Win }).window = {
    location: { origin: ORIGIN, href: "", pathname },
  };
}

function currentHref() {
  return (globalThis as unknown as { window: Win }).window.location.href;
}

beforeEach(() => setLocation("/"));

afterEach(() => {
  vi.resetModules();
  delete (globalThis as { window?: Win }).window;
});

async function loadStartLogin() {
  vi.resetModules();
  return import("../client/src/const");
}

describe("startLogin", () => {
  it("navigates to the sign-in page", async () => {
    const { startLogin } = await loadStartLogin();
    startLogin();
    expect(currentHref()).toContain("/login");
  });

  it("remembers where the visitor was, so sign-in can return them", async () => {
    setLocation("/rooms/12");
    const { startLogin } = await loadStartLogin();
    startLogin();
    const url = new URL(currentHref(), ORIGIN);
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("next")).toBe("/rooms/12");
  });

  it("never sends anyone to the development-only login route", async () => {
    // That route bypasses sign-in and grants admin, so the server answers 404
    // for it in production. Reaching it from the UI was the old dead end.
    const { startLogin } = await loadStartLogin();
    startLogin();
    expect(currentHref()).not.toContain("/api/dev/owner-login");
  });

  it("does not loop when the visitor is already on the sign-in page", async () => {
    setLocation("/login");
    const { startLogin } = await loadStartLogin();
    startLogin();
    const url = new URL(currentHref(), ORIGIN);
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("next")).toBeNull();
  });

  it("does not try to return the visitor to an API path", async () => {
    setLocation("/api/trpc/auth.me");
    const { startLogin } = await loadStartLogin();
    startLogin();
    expect(new URL(currentHref(), ORIGIN).searchParams.get("next")).toBeNull();
  });
});
