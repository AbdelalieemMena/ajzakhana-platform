// Guards the bug that made production render blank: on Vercel the function is
// the only thing serving the client build, and it used to answer *every*
// non-/api path with index.html. The browser then received HTML where it asked
// for JavaScript, the bundle never executed, and the page stayed empty while
// every response was a cheerful 200.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createApp } from "./_core/app.js";

const originalCwd = process.cwd();
const originalVercel = process.env.VERCEL;

let root: string;
let baseUrl: string;
let close: () => Promise<void>;

async function get(pathname: string) {
  const res = await fetch(baseUrl + pathname);
  return {
    status: res.status,
    type: (res.headers.get("content-type") ?? "").split(";")[0],
    body: await res.text(),
  };
}

beforeAll(async () => {
  // A stand-in for the built client, so the test does not need `vite build`.
  root = fs.mkdtempSync(path.join(os.tmpdir(), "ajzakhana-static-"));
  fs.mkdirSync(path.join(root, "public", "assets"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "public", "index.html"),
    '<!doctype html><html lang="ar" dir="rtl"><body><div id="root"></div></body></html>'
  );
  fs.writeFileSync(
    path.join(root, "public", "assets", "index-TEST.js"),
    'console.log("bundle");'
  );
  fs.writeFileSync(path.join(root, "public", "manifest.json"), '{"name":"أجزخانة"}');

  process.chdir(root);
  process.env.VERCEL = "1";

  const app = createApp();
  const server = app.listen(0);
  await new Promise(resolve => server.once("listening", resolve));
  const address = server.address();
  if (typeof address === "string" || address === null) {
    throw new Error("expected a TCP address");
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
  close = () => new Promise(resolve => server.close(() => resolve()));
});

afterAll(async () => {
  await close?.();
  process.chdir(originalCwd);
  if (originalVercel === undefined) delete process.env.VERCEL;
  else process.env.VERCEL = originalVercel;
  fs.rmSync(root, { recursive: true, force: true });
});

describe("serving the client build on Vercel", () => {
  it("serves the JS bundle as JavaScript, not as index.html", async () => {
    const res = await get("/assets/index-TEST.js");
    expect(res.status).toBe(200);
    expect(res.type).toBe("text/javascript");
    expect(res.body).toContain('console.log("bundle")');
    expect(res.body).not.toContain("<!doctype html");
  });

  it("serves other real files with their own content type", async () => {
    const manifest = await get("/manifest.json");
    expect(manifest.status).toBe(200);
    expect(manifest.type).toBe("application/json");
  });

  it("caches hashed assets for good and revalidates the entry points", async () => {
    const asset = await fetch(baseUrl + "/assets/index-TEST.js");
    expect(asset.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    for (const entry of ["/manifest.json", "/", "/pricing"]) {
      const res = await fetch(baseUrl + entry);
      expect(res.headers.get("cache-control")).toBe("no-cache");
    }
  });

  it("answers a missing asset with 404 rather than index.html", async () => {
    // The blank-page signature: a 200 full of HTML for a path the browser is
    // going to hand to a <script> tag.
    const res = await get("/assets/does-not-exist.js");
    expect(res.status).toBe(404);
    expect(res.body).not.toContain("<!doctype html");
  });

  it("still serves index.html for client routes", async () => {
    for (const route of ["/", "/pricing", "/rooms/12"]) {
      const res = await get(route);
      expect(res.status).toBe(200);
      expect(res.type).toBe("text/html");
      expect(res.body).toContain('id="root"');
    }
  });

  it("leaves /api to the API", async () => {
    const res = await get("/api/health");
    expect(res.type).toBe("application/json");
  });

  it("reports readiness honestly instead of a bare ok", async () => {
    // The old health route answered {"ok":true} with no database and no
    // JWT_SECRET, so a deployment that could not serve a single signed-in user
    // looked healthy. It must report the database and name what is missing.
    const res = await get("/api/health");
    const body = JSON.parse(res.body) as {
      ok: boolean;
      database: string;
      missingConfig?: string[];
    };
    expect(["ok", "unreachable", "not-configured"]).toContain(body.database);
    expect(typeof body.ok).toBe("boolean");
    // Whatever it reports, it must never echo a secret back.
    expect(res.body).not.toContain(process.env.JWT_SECRET ?? "@@no-secret@@");
  });
});
