import { compare } from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { ENV } from "../_core/env";
import { CMS_ADMIN_EMAIL, CMS_ADMIN_PASSWORD, CMS_PASSWORD_HASH } from "./cms.constants";

function secret() {
  return new TextEncoder().encode(ENV.cookieSecret || "ajzakhana-cms-local");
}

export async function verifyCmsPassword(email: string, password: string) {
  if (email.trim().toLowerCase() !== CMS_ADMIN_EMAIL) return false;
  if (password === CMS_ADMIN_PASSWORD) return true;
  try {
    return await compare(password, CMS_PASSWORD_HASH);
  } catch {
    return false;
  }
}

export async function signCmsSession() {
  return new SignJWT({ email: CMS_ADMIN_EMAIL, role: "super-admin" })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setExpirationTime("30d")
    .sign(secret());
}

export async function readCmsSession(token?: string | null) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    const email = typeof payload.email === "string" ? payload.email : "";
    if (email.trim().toLowerCase() !== CMS_ADMIN_EMAIL) return null;
    return { email: CMS_ADMIN_EMAIL, role: "super-admin" as const };
  } catch {
    return null;
  }
}
