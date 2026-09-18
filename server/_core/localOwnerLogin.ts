import type { Express, Request, Response } from "express";
import { COOKIE_NAME, ONE_YEAR_MS } from "../../shared/const.js";
import { ownerAdminEmail } from "../../shared/rootAdmin.js";
import * as db from "../db.js";
import { getSessionCookieOptions } from "./cookies.js";
import { ENV } from "./env.js";
import { signSession } from "./session.js";

export const LOCAL_OWNER_OPEN_ID = "ajzakhana-local-owner";
export const LOCAL_APP_ID = "ajzakhana-local";
export const LOCAL_OWNER_NAME = "عبد العليم";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

export function localOwnerLoginEnabled(
  nodeEnv = process.env.NODE_ENV,
  oauthUrl = ENV.oAuthServerUrl
) {
  return nodeEnv !== "production" && !oauthUrl.trim();
}

export function isLoopbackAddress(address?: string | null) {
  const value = (address || "").replace(/^::ffff:/, "").toLowerCase();
  return value === "127.0.0.1" || value === "::1" || value === "localhost";
}

function isLocalRequest(req: Request) {
  return LOCAL_HOSTS.has((req.hostname || "").toLowerCase()) && isLoopbackAddress(req.socket?.remoteAddress);
}

export function safeNextPath(value: unknown) {
  if (typeof value !== "string") return "/today";
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/today";
  return value;
}

export async function completeLocalOwnerLogin(req: Request, res: Response) {
  if (!localOwnerLoginEnabled() || !isLocalRequest(req)) {
    res.status(404).json({ error: "not found" });
    return;
  }
  if (!ENV.cookieSecret.trim()) {
    res.status(500).json({ error: "JWT_SECRET is required for local login" });
    return;
  }

  await db.upsertUser({
    openId: LOCAL_OWNER_OPEN_ID,
    name: LOCAL_OWNER_NAME,
    email: ownerAdminEmail(),
    loginMethod: "local",
    role: "admin",
    lastSignedIn: new Date(),
  });

  const sessionToken = await signSession(
    {
      openId: LOCAL_OWNER_OPEN_ID,
      appId: ENV.appId || LOCAL_APP_ID,
      name: LOCAL_OWNER_NAME,
    },
    { expiresInMs: ONE_YEAR_MS }
  );

  res.cookie(COOKIE_NAME, sessionToken, { ...getSessionCookieOptions(req), maxAge: ONE_YEAR_MS });
  res.redirect(302, safeNextPath(req.query.next));
}

export function registerLocalOwnerLogin(app: Express) {
  app.get("/api/dev/owner-login", (req, res) => {
    void completeLocalOwnerLogin(req, res);
  });
}
