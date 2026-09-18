// Every production outage this project has had came from a missing setting that
// the server treated as normal: it booted, answered {"ok":true}, and then failed
// one request at a time. These tests pin the behaviour that makes that visible.
import { afterEach, describe, expect, it, vi } from "vitest";

const ORIGINAL = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL)) delete process.env[key];
  }
  Object.assign(process.env, ORIGINAL);
});

// ENV is captured when the module is first imported, so each case needs a fresh
// copy of the module graph.
async function loadConfig(env: Record<string, string | undefined>) {
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  vi.resetModules();
  return import("./_core/config");
}

const CONFIGURED = {
  NODE_ENV: "production",
  JWT_SECRET: "secret",
  DATABASE_URL: "postgresql://example",
  OAUTH_SERVER_URL: "https://oauth.example",
  VITE_APP_ID: "app",
};

describe("production configuration", () => {
  it("names every required setting that is missing", async () => {
    const config = await loadConfig({
      NODE_ENV: "production",
      JWT_SECRET: undefined,
      DATABASE_URL: undefined,
      OAUTH_SERVER_URL: undefined,
      VITE_APP_ID: undefined,
    });
    const keys = config.missingProductionConfig().map(problem => problem.key);
    expect(keys).toEqual([
      "JWT_SECRET",
      "DATABASE_URL",
      "OAUTH_SERVER_URL",
      "VITE_APP_ID",
    ]);
  });

  it("is satisfied once they are all set", async () => {
    const config = await loadConfig(CONFIGURED);
    expect(config.missingProductionConfig()).toEqual([]);
  });

  it("stays quiet outside production, where local work has no such settings", async () => {
    const config = await loadConfig({
      NODE_ENV: "development",
      JWT_SECRET: undefined,
      DATABASE_URL: undefined,
      OAUTH_SERVER_URL: undefined,
      VITE_APP_ID: undefined,
    });
    expect(config.missingProductionConfig()).toEqual([]);
    expect(config.missingOperatorConfig()).toEqual([]);
  });

  it("treats a missing operator roster as a warning, not a blocker", async () => {
    // Without it nobody is promoted by email, but stored admin roles still work,
    // so it must not be reported as a reason the deployment is unusable.
    const config = await loadConfig({ ...CONFIGURED, ROOT_ADMIN_EMAILS: undefined });
    expect(config.missingProductionConfig()).toEqual([]);
    expect(config.missingOperatorConfig().map(p => p.key)).toEqual(["ROOT_ADMIN_EMAILS"]);
  });

  it("describes problems by name without leaking any value", async () => {
    const config = await loadConfig({ ...CONFIGURED, JWT_SECRET: "" });
    const text = config.describeConfigProblems(config.missingProductionConfig());
    expect(text).toContain("JWT_SECRET");
    expect(text).not.toContain("postgresql://example");
    expect(text).not.toContain("secret");
  });

  it("whitespace does not count as a configured value", async () => {
    const config = await loadConfig({ ...CONFIGURED, DATABASE_URL: "   " });
    expect(config.missingProductionConfig().map(p => p.key)).toEqual(["DATABASE_URL"]);
  });
});
