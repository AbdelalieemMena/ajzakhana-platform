// The session layer, independent of any identity provider.
//
// This was previously tangled into the Manus SDK, which made the only way to
// sign in depend on a service the project no longer uses. Signing and verifying
// a session is ordinary JWT work and belongs on its own, so password sign-in —
// or anything added later — can issue the same cookie.
import { parse as parseCookieHeader } from "cookie";
import type { Request } from "express";
import { jwtVerify, SignJWT } from "jose";

import type { User } from "../../drizzle/schema.js";
import { COOKIE_NAME, ONE_YEAR_MS } from "../../shared/const.js";
import { ForbiddenError } from "../../shared/_core/errors.js";
import { getUserByOpenId } from "../db.js";
import { ENV } from "./env.js";

export type SessionPayload = {
  openId: string;
  appId: string;
  name: string;
};

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0;

function sessionSecret() {
  const secret = ENV.cookieSecret.trim();
  if (!secret && ENV.isProduction) {
    throw new Error("JWT_SECRET is required in production");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(
  payload: SessionPayload,
  options: { expiresInMs?: number } = {}
): Promise<string> {
  const expiresInMs = options.expiresInMs ?? ONE_YEAR_MS;
  const expirationSeconds = Math.floor((Date.now() + expiresInMs) / 1000);

  return new SignJWT({
    openId: payload.openId,
    appId: payload.appId,
    name: payload.name,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setExpirationTime(expirationSeconds)
    .sign(sessionSecret());
}

export async function createSessionToken(
  openId: string,
  options: { expiresInMs?: number; name?: string } = {}
): Promise<string> {
  return signSession(
    {
      openId,
      appId: ENV.appId || "ajzakhana",
      name: options.name || "Ajzakhana",
    },
    options
  );
}

export async function verifySession(
  cookieValue: string | undefined | null
): Promise<SessionPayload | null> {
  if (!cookieValue) return null;

  try {
    const { payload } = await jwtVerify(cookieValue, sessionSecret(), {
      algorithms: ["HS256"],
    });
    const { openId, appId, name } = payload as Record<string, unknown>;

    if (!isNonEmptyString(openId) || !isNonEmptyString(appId) || !isNonEmptyString(name)) {
      console.warn("[Auth] Session payload missing required fields");
      return null;
    }

    return { openId, appId, name };
  } catch (error) {
    console.warn("[Auth] Session verification failed", String(error));
    return null;
  }
}

/** The signed-in user for a request. */
export type AuthenticatedUser = User;

/**
 * Resolve the session cookie to a user, or refuse.
 *
 * The previous version also fell back to asking the identity provider for a
 * user it did not recognise, which is why an unknown openId used to reach the
 * network. Accounts are created here now, so an unrecognised session is simply
 * not a session.
 */
export async function authenticateRequest(req: Request): Promise<AuthenticatedUser> {
  const cookies = req.headers.cookie ? parseCookieHeader(req.headers.cookie) : {};
  let sessionToken: string | undefined = cookies[COOKIE_NAME];

  // Bearer fallback for browsers that block cookies in an iframe (Safari ITP,
  // private browsing, in-app WebViews).
  if (!sessionToken) {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
      sessionToken = authHeader.slice(7);
    }
  }

  const session = await verifySession(sessionToken);
  if (!session) throw ForbiddenError("Invalid session cookie");

  const user = await getUserByOpenId(session.openId);
  if (!user) throw ForbiddenError("User not found");

  return user;
}
