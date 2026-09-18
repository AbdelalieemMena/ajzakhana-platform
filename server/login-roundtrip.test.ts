// Integration: the client's half of login has to fit the server's half.
//
// startLogin mints a nonce, stores it in a cookie and encodes it into `state`.
// /api/oauth/callback decodes `state` and requires the nonce to match that
// cookie. If those two drift apart, every login dies at "invalid oauth state"
// and the only symptom is a button that appears to do nothing — the same
// symptom as the missing configuration, from a completely different cause.
// This runs the real express app so the two halves are checked against each
// other rather than against a copy of the assumption.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createApp } from "./_core/app.js";
import { OAUTH_STATE_COOKIE, encodeOAuthState } from "../shared/const.js";

let baseUrl: string;
let close: () => Promise<void>;

beforeAll(async () => {
  const server = createApp().listen(0);
  await new Promise(resolve => server.once("listening", resolve));
  const address = server.address();
  if (typeof address === "string" || address === null) throw new Error("expected a TCP address");
  baseUrl = `http://127.0.0.1:${address.port}`;
  close = () => new Promise(resolve => server.close(() => resolve()));
});

afterAll(async () => {
  await close?.();
});

function callbackUrl(params: Record<string, string>) {
  const url = new URL(`${baseUrl}/api/oauth/callback`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return url.toString();
}

// What startLogin puts on the wire, without importing the browser module.
function stateFor(nonce: string) {
  return encodeOAuthState({
    redirectUri: `${baseUrl}/api/oauth/callback`,
    nonce,
  });
}

describe("OAuth callback contract", () => {
  it("rejects a callback with no code or state", async () => {
    const res = await fetch(callbackUrl({}));
    expect(res.status).toBe(400);
  });

  it("rejects a forged state that no browser cookie backs", async () => {
    // An attacker can construct `state` freely, but cannot plant the cookie in
    // the victim's browser. This is the whole point of the nonce.
    const res = await fetch(
      callbackUrl({ code: "any", state: stateFor("attacker-chosen") })
    );
    expect(res.status).toBe(403);
  });

  it("rejects a state whose nonce does not match the cookie", async () => {
    const res = await fetch(callbackUrl({ code: "any", state: stateFor("nonce-a") }), {
      headers: { cookie: `${OAUTH_STATE_COOKIE}=nonce-b` },
    });
    expect(res.status).toBe(403);
  });

  it("accepts the nonce pairing that startLogin produces, and only then tries the exchange", async () => {
    // With a matching cookie the CSRF guard passes and the request reaches the
    // token exchange, which fails here because no OAuth server is configured in
    // tests. Anything other than 403 proves the two halves agree on the nonce.
    const nonce = "matching-nonce";
    const res = await fetch(callbackUrl({ code: "any", state: stateFor(nonce) }), {
      headers: { cookie: `${OAUTH_STATE_COOKIE}=${nonce}` },
    });
    expect(res.status).not.toBe(403);
    expect(res.status).not.toBe(400);
  });

  it("clears the one-time cookie so a state cannot be replayed", async () => {
    const nonce = "single-use";
    const res = await fetch(callbackUrl({ code: "any", state: stateFor(nonce) }), {
      headers: { cookie: `${OAUTH_STATE_COOKIE}=${nonce}` },
    });
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(OAUTH_STATE_COOKIE);
  });
});
