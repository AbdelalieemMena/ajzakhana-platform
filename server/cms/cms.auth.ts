import { compare } from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { ENV } from "../_core/env.js";
import { canAccessAdmin } from "../../shared/rootAdmin.js";
import {
  cmsAdminEmail,
  LOCAL_CMS_PASSWORD,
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

export async function verifyCmsPassword(email: string, password: string) {
  const owner = cmsAdminEmail();
  // No roster configured means no password login, rather than a login that
  // any blank email would satisfy.
  if (!owner) return false;
  if (email.trim().toLowerCase() !== owner) return false;
  const fromEnv = cmsPasswordFromEnv();
  if (fromEnv && password === fromEnv) return true;
  const hash = cmsPasswordHashFromEnv();
  if (hash) {
    try {
      return await compare(password, hash);
    } catch {
      return false;
    }
  }
  if (process.env.NODE_ENV !== "production" && password === LOCAL_CMS_PASSWORD) return true;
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
