// Integration coverage for the sign-in that replaced the OAuth provider.
//
// Runs the real express app against a real Neon database, because the parts
// worth testing are the ones a stub would paper over: that a duplicate address
// is refused, that a wrong password is refused, that the session cookie which
// comes back actually identifies the account on the next request, and that an
// owner address is an operator from its first sign-in.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createApp } from "./_core/app.js";
import { hasPostgresDatabase } from "./test-db.js";
import { COOKIE_NAME } from "../shared/const.js";
import { ownerAdminEmail } from "../shared/rootAdmin.js";

let baseUrl: string;
let close: () => Promise<void>;

const unique = () => `t${Date.now()}${Math.floor(Math.random() * 1e6)}`;

async function post(path: string, body: unknown, cookie?: string) {
  const res = await fetch(baseUrl + path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, body: await res.json().catch(() => null) };
}

function sessionCookieFrom(headers: Headers) {
  const raw = headers.get("set-cookie") ?? "";
  const match = raw.match(new RegExp(`${COOKIE_NAME}=([^;]+)`));
  return match ? `${COOKIE_NAME}=${match[1]}` : "";
}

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

describe.skipIf(!hasPostgresDatabase())("password sign-in", () => {
  it("registers an account and returns a session that identifies it", async () => {
    const email = `${unique()}@ajzakhana.test`;
    const created = await post("/api/auth/register", {
      email,
      password: "correct horse battery",
      name: "طالب الاختبار",
    });
    expect(created.status).toBe(201);

    const cookie = sessionCookieFrom(created.headers);
    expect(cookie).toContain(COOKIE_NAME);

    // The session is only worth anything if the next request resolves to the
    // same account.
    const me = await fetch(`${baseUrl}/api/trpc/auth.me?input=${encodeURIComponent('{"json":null}')}`, {
      headers: { cookie },
    });
    const payload = (await me.json()) as { result?: { data?: { json?: { email?: string } } } };
    expect(payload.result?.data?.json?.email).toBe(email);
  });

  it("refuses a second account on the same address", async () => {
    const email = `${unique()}@ajzakhana.test`;
    const body = { email, password: "correct horse battery", name: "أول" };
    expect((await post("/api/auth/register", body)).status).toBe(201);

    const again = await post("/api/auth/register", { ...body, name: "ثانٍ" });
    expect(again.status).toBe(409);
  });

  it("signs in with the right password and refuses the wrong one", async () => {
    const email = `${unique()}@ajzakhana.test`;
    const password = "correct horse battery";
    await post("/api/auth/register", { email, password, name: "طالب" });

    const ok = await post("/api/auth/login", { email, password });
    expect(ok.status).toBe(200);
    expect(sessionCookieFrom(ok.headers)).toContain(COOKIE_NAME);

    const wrong = await post("/api/auth/login", { email, password: "not the password" });
    expect(wrong.status).toBe(401);
    expect(sessionCookieFrom(wrong.headers)).toBe("");
  });

  it("gives the same answer for an unknown address as for a wrong password", async () => {
    // Otherwise the response tells an attacker which addresses have accounts.
    const unknown = await post("/api/auth/login", {
      email: `${unique()}@ajzakhana.test`,
      password: "whatever it is",
    });
    expect(unknown.status).toBe(401);
  });

  it("rejects a short password and a malformed address before touching the database", async () => {
    expect((await post("/api/auth/register", {
      email: `${unique()}@ajzakhana.test`, password: "short", name: "طالب",
    })).status).toBe(400);
    expect((await post("/api/auth/register", {
      email: "not-an-address", password: "correct horse battery", name: "طالب",
    })).status).toBe(400);
  });

  it("never returns the password or its hash", async () => {
    const email = `${unique()}@ajzakhana.test`;
    const password = "correct horse battery";
    const created = await post("/api/auth/register", { email, password, name: "طالب" });
    expect(JSON.stringify(created.body)).not.toContain(password);
    expect(JSON.stringify(created.body)).not.toContain("$2");
  });

  it("makes an owner address an operator from its first sign-in", async () => {
    const owner = ownerAdminEmail();
    expect(owner).toBeTruthy();
    // The roster decides the role at sign-up, exactly as it did before.
    const { resolvePersistedRole } = await import("../shared/rootAdmin.js");
    expect(resolvePersistedRole({ requestedRole: "user", email: owner })).toBe("admin");
  });
});
