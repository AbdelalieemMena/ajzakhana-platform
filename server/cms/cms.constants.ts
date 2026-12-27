import { ownerAdminEmail } from "../../shared/rootAdmin.js";

export const CMS_COOKIE = "ajzakhana_cms";
export const CMS_VISITOR_COOKIE = "ajzakhana_vid";

// "" when no roster is configured. Callers must fail closed on that.
export function cmsAdminEmail() {
  return ownerAdminEmail();
}

export function cmsPasswordFromEnv() {
  return process.env.CMS_ADMIN_PASSWORD?.trim() || "";
}

export function cmsPasswordHashFromEnv() {
  return process.env.CMS_ADMIN_PASSWORD_HASH?.trim() || "";
}

export function cmsPasswordLoginConfigured() {
  return Boolean(cmsAdminEmail() && (cmsPasswordFromEnv() || cmsPasswordHashFromEnv()));
}
