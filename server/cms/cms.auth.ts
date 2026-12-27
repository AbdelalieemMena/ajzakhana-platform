import { compare } from "bcryptjs";
import { timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { ENV } from "../_core/env.js";
import { canAccessAdmin } from "../../shared/rootAdmin.js";
import {
  cmsAdminEmail,
  cmsPasswordFromEnv,
  cmsPasswordHashFromEnv,
} from "./cms.constants.js";

export type CmsOperator = { email: string; role: "super-admin" };

export function operatorFromAppUser(user?: { email?: string | null; role?: string | null } | null): CmsOperator | null {
  if (!user || !canAccessAdmin(user)) return null;
  return { email: user.email?.trim() || cmsAdminEmail(), role: "super-admin" };
}

export async function resolveCmsOperator(
  cmsToken: string | undefined,
  appUser?: { email?: string | null; role?: string | null } | null
): Promise<CmsOperator | null> {
  return (await readCmsSession(cmsToken)) ?? operatorFromAppUser(appUser);
}

function secret() {
  const value = ENV.cookieSecret.trim();
  if (value) return new TextEncoder().encode(value);
  if (ENV.isProduction) throw new Error("JWT_SECRET is required in production");
  return new TextEncoder().encode("ajzakhana-cms-local");
}

function safeEqualText(provided: string, expected: string) {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Verifies standalone studio password login against environment configuration.
 * Fails closed when ROOT_ADMIN_EMAILS or CMS_ADMIN_PASSWORD(_HASH) is unset —
 * no password is ever hardcoded in source control.
 */
export async function verifyCmsPassword(email: string, password: string) {
  const owner = cmsAdminEmail();
  if (!owner || !password) return false;
  if (email.trim().toLowerCase() !== owner) return false;

  const hash = cmsPasswordHashFromEnv();
  if (hash) {
    try {
      return await compare(password, hash);
    } catch {
      return false;
    }
  }

  const fromEnv = cmsPasswordFromEnv();
  if (fromEnv) {
    return safeEqualText(password, fromEnv);
  }

  return false;
}

export async function signCmsSession() {
  return new SignJWT({ email: cmsAdminEmail(), role: "super-admin" })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setExpirationTime("30d")
    .sign(secret());
}

export async function readCmsSession(token?: string | null) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    const owner = cmsAdminEmail();
    if (!owner) return null;
    const email = typeof payload.email === "string" ? payload.email : "";
    if (email.trim().toLowerCase() !== owner) return null;
    return { email: owner, role: "super-admin" as const };
  } catch {
    return null;
  }
}
