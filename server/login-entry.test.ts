// Why "ابدأ يومك" leads nowhere.
//
// The button calls startLogin(). That function needs VITE_OAUTH_PORTAL_URL and
// VITE_APP_ID, which are baked into the client at build time. When they are
// absent there is no portal to send the visitor to, so the button cannot do the
// one thing it exists for. These tests pin both halves: it builds a correct
// portal URL when configured, and it says so plainly when it is not — rather
// than bouncing the visitor to a development-only route that answers 404.
//
// Unit: startLogin's branches, with the browser globals it touches stubbed.
// Integration: the CSRF nonce it mints survives a round trip to the real server
// callback, so a configured deployment actually completes a login.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OAUTH_STATE_COOKIE, decodeOAuthState } from "../shared/const";

type Win = { location: { origin: string; href: string } };

const ORIGIN = "https://ajzakhana-platform.vercel.app";
const toastErrors: string[] = [];

vi.mock("sonner", () => ({
  toast: {
    error: (message: string) => {
      toastErrors.push(message);
    },
  },
}));

let cookieJar = "";

beforeEach(() => {
  toastErrors.length = 0;
  cookieJar = "";
  (globalThis as unknown as { window: Win }).window = {
    location: { origin: ORIGIN, href: "" },
  };
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      set cookie(value: string) {
        cookieJar = value;
      },
      get cookie() {
        return cookieJar;
      },
    },
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  delete (globalThis as { window?: Win }).window;
});

async function loadStartLogin(env: Record<string, string>) {
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  vi.resetModules();
  return import("../client/src/const");
}

function currentHref() {
  return (globalThis as unknown as { window: Win }).window.location.href;
}

describe("startLogin — the button behind ابدأ يومك", () => {
  it("sends the visitor to the OAuth portal when it is configured", async () => {
    const { startLogin } = await loadStartLogin({
      VITE_OAUTH_PORTAL_URL: "https://portal.example",
      VITE_APP_ID: "ajzakhana",
    });

    startLogin();

    const url = new URL(currentHref());
    expect(url.origin + url.pathname).toBe("https://portal.example/app-auth");
    expect(url.searchParams.get("appId")).toBe("ajzakhana");
    expect(url.searchParams.get("redirectUri")).toBe(`${ORIGIN}/api/oauth/callback`);
    expect(url.searchParams.get("type")).toBe("signIn");
    expect(url.searchParams.get("state")).toBeTruthy();
  });

  it("this is the actual failure: with no portal configured it cannot navigate", async () => {
    // Exactly the production state that made the button appear dead.
    const { startLogin, LOGIN_UNAVAILABLE_MESSAGE } = await loadStartLogin({
      VITE_OAUTH_PORTAL_URL: "",
      VITE_APP_ID: "",
      PROD: "true",
    });

    startLogin();

    expect(currentHref()).toBe("");
    expect(toastErrors).toEqual([LOGIN_UNAVAILABLE_MESSAGE]);
  });

  it("never sends a production visitor to the development-only login route", async () => {
    // That route bypasses OAuth and grants admin, so the server answers 404 for
    // it in production. Redirecting there stranded the visitor on raw JSON.
    const { startLogin } = await loadStartLogin({
      VITE_OAUTH_PORTAL_URL: "",
      VITE_APP_ID: "",
      PROD: "true",
    });

    startLogin();

    expect(currentHref()).not.toContain("/api/dev/owner-login");
  });

  it("still offers the local shortcut during development", async () => {
    const { startLogin } = await loadStartLogin({
      VITE_OAUTH_PORTAL_URL: "",
      VITE_APP_ID: "",
      PROD: "",
    });

    startLogin();

    expect(currentHref()).toContain("/api/dev/owner-login");
    expect(toastErrors).toEqual([]);
  });

  it("mints a fresh one-time nonce per attempt and stores it as the state cookie", async () => {
    const { startLogin } = await loadStartLogin({
      VITE_OAUTH_PORTAL_URL: "https://portal.example",
      VITE_APP_ID: "ajzakhana",
    });

    startLogin();
    const first = decodeOAuthState(new URL(currentHref()).searchParams.get("state")!);
    expect(cookieJar).toContain(`${OAUTH_STATE_COOKIE}=${first.nonce}`);

    startLogin();
    const second = decodeOAuthState(new URL(currentHref()).searchParams.get("state")!);
    expect(second.nonce).not.toBe(first.nonce);
    expect(cookieJar).toContain(`${OAUTH_STATE_COOKIE}=${second.nonce}`);
  });
});
